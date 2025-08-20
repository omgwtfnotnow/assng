from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime
import uuid

class BoundingBox(BaseModel):
    x: int
    y: int
    width: int
    height: int

class PIIItem(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    type: str  # Full Name, Address, Date of Birth, etc.
    confidence: float  # 0.0 to 1.0
    bounds: BoundingBox
    text: str = "[REDACTED]"  # Original text is redacted for security

class PIIDetectionRequest(BaseModel):
    # File upload is handled separately via FastAPI's UploadFile
    pass

class PIIDetectionResult(BaseModel):
    success: bool = True
    detection_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    original_filename: str
    detected_pii: List[PIIItem]
    confidence_score: float
    processing_time_ms: int
    masked_image_url: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    metadata: dict = {}

class PIIDetectionResponse(BaseModel):
    success: bool
    detection_id: str
    detected_pii: List[PIIItem]
    masked_image_url: str
    processing_time_ms: int
    confidence_score: float