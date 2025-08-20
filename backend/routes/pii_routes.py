from fastapi import APIRouter, UploadFile, File, HTTPException
from fastapi.responses import StreamingResponse
import io
import os
import logging
from typing import List
from PIL import Image

from services.pii_detector import PIIDetectionService
from models.pii_models import PIIDetectionResponse, PIIDetectionResult

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/pii", tags=["PII Detection"])

# Initialize PII detection service
pii_service = PIIDetectionService()

# In-memory storage for demo (in production, use proper storage)
detection_results = {}
masked_images = {}

@router.post("/detect", response_model=PIIDetectionResponse)
async def detect_pii(file: UploadFile = File(...)):
    """
    Upload an image and detect PII within it.
    Returns detection results and URL for masked image.
    """
    try:
        # Validate file type
        if not file.content_type or not file.content_type.startswith('image/'):
            raise HTTPException(status_code=400, detail="File must be an image")
        
        # Validate file size (max 10MB)
        contents = await file.read()
        if len(contents) > 10 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="File size too large. Max 10MB allowed.")
        
        logger.info(f"Processing image: {file.filename}, size: {len(contents)} bytes")
        
        # Process image for PII detection
        detected_pii, masked_image, processing_time = pii_service.process_image(
            contents, file.filename
        )
        
        # Create detection result
        result = PIIDetectionResult(
            original_filename=file.filename,
            detected_pii=detected_pii,
            confidence_score=sum(pii.confidence for pii in detected_pii) / len(detected_pii) if detected_pii else 0,
            processing_time_ms=processing_time,
            metadata={
                "file_size": len(contents),
                "pii_count": len(detected_pii),
                "content_type": file.content_type
            }
        )
        
        # Store results and masked image
        detection_results[result.detection_id] = result
        masked_images[result.detection_id] = masked_image
        
        # Generate masked image URL
        masked_image_url = f"/api/pii/masked/{result.detection_id}"
        result.masked_image_url = masked_image_url
        
        logger.info(f"PII detection completed: {len(detected_pii)} items found")
        
        return PIIDetectionResponse(
            success=True,
            detection_id=result.detection_id,
            detected_pii=detected_pii,
            masked_image_url=masked_image_url,
            processing_time_ms=processing_time,
            confidence_score=result.confidence_score
        )
        
    except Exception as e:
        logger.error(f"Error in PII detection: {str(e)}")
        raise HTTPException(status_code=500, detail="Internal server error during PII detection")

@router.get("/masked/{detection_id}")
async def get_masked_image(detection_id: str):
    """
    Download the masked image for a given detection ID.
    """
    try:
        if detection_id not in masked_images:
            raise HTTPException(status_code=404, detail="Masked image not found")
        
        masked_image = masked_images[detection_id]
        
        # Convert PIL image to bytes
        img_byte_arr = io.BytesIO()
        masked_image.save(img_byte_arr, format='PNG')
        img_byte_arr.seek(0)
        
        return StreamingResponse(
            io.BytesIO(img_byte_arr.getvalue()),
            media_type="image/png",
            headers={"Content-Disposition": f"inline; filename=masked_{detection_id}.png"}
        )
        
    except Exception as e:
        logger.error(f"Error serving masked image: {str(e)}")
        raise HTTPException(status_code=500, detail="Error serving masked image")

@router.get("/results/{detection_id}")
async def get_detection_result(detection_id: str):
    """
    Get detection results for a given detection ID.
    """
    if detection_id not in detection_results:
        raise HTTPException(status_code=404, detail="Detection result not found")
    
    return detection_results[detection_id]

@router.delete("/cleanup/{detection_id}")
async def cleanup_detection(detection_id: str):
    """
    Clean up stored data for a detection (for privacy).
    """
    removed = False
    
    if detection_id in detection_results:
        del detection_results[detection_id]
        removed = True
    
    if detection_id in masked_images:
        del masked_images[detection_id]
        removed = True
    
    if not removed:
        raise HTTPException(status_code=404, detail="Detection not found")
    
    return {"message": "Detection data cleaned up successfully"}