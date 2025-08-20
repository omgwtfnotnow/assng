# PII Detection API Contracts

## Backend Implementation Plan

### 1. API Endpoints

#### POST `/api/detect-pii`
- **Purpose**: Upload image and detect PII
- **Request**: Multipart form with image file
- **Response**: JSON with detection results and masked image URL

```json
{
  "success": true,
  "detection_id": "uuid",
  "detected_pii": [
    {
      "id": "pii_1",
      "type": "Full Name",
      "confidence": 0.95,
      "bounds": {"x": 100, "y": 50, "width": 200, "height": 30},
      "text": "[REDACTED]"
    }
  ],
  "masked_image_url": "/api/images/masked/detection_id.jpg",
  "processing_time_ms": 1500
}
```

#### GET `/api/images/masked/{detection_id}`
- **Purpose**: Download masked image
- **Response**: Image file with PII masked

### 2. Data Models

#### PIIDetectionResult
- detection_id: str
- original_filename: str  
- detected_pii: List[PIIItem]
- confidence_score: float
- processing_time: int
- created_at: datetime

#### PIIItem
- pii_type: str
- confidence: float
- bounds: BoundingBox
- masked_text: str

### 3. Image Processing Pipeline

1. **Upload Handling**: Save uploaded images temporarily
2. **PII Detection**: Use OCR + text analysis to detect PII
3. **Image Masking**: Draw black rectangles over detected areas  
4. **Storage**: Save masked images with unique IDs
5. **Cleanup**: Remove temporary files after processing

### 4. Technology Stack

- **OCR**: Tesseract or EasyOCR for text extraction
- **PII Detection**: Regex patterns + NER models
- **Image Processing**: Pillow for masking operations
- **File Storage**: Local filesystem with cleanup jobs

### 5. Frontend Integration Changes

- Replace mock data calls with actual API calls
- Update `PIIDetector.js` to call `/api/detect-pii`
- Modify `ImageViewer.js` to display actual masked images
- Remove mock data system after backend integration

### 6. Security Considerations

- File upload validation (size, type, virus scanning)
- Temporary file cleanup after processing
- Rate limiting on API endpoints
- No persistent storage of sensitive images