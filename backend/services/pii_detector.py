import re
import time
from typing import List, Tuple
from PIL import Image, ImageDraw
import io
import logging

from models.pii_models import PIIItem, BoundingBox

logger = logging.getLogger(__name__)

class PIIDetectionService:
    """
    PII Detection service using OCR and pattern matching.
    This is a simplified implementation for demonstration purposes.
    """
    
    def __init__(self):
        # PII detection patterns
        self.pii_patterns = {
            'Aadhaar Number': r'\b\d{4}\s?\d{4}\s?\d{4}\b',
            'Phone Number': r'(\+91|91)?[-.\s]?[6-9]\d{9}',
            'Email Address': r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b',
            'Date of Birth': r'\b\d{1,2}[/-]\d{1,2}[/-]\d{4}\b',
            'PAN Number': r'\b[A-Z]{5}\d{4}[A-Z]\b',
            'Full Name': r'\b[A-Z][a-z]+\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?\b'
        }
    
    def detect_pii_in_text(self, text: str) -> List[PIIItem]:
        """Detect PII patterns in extracted text"""
        detected_pii = []
        
        for pii_type, pattern in self.pii_patterns.items():
            matches = re.finditer(pattern, text, re.IGNORECASE)
            for match in matches:
                # Generate mock bounding box (in a real implementation, this would come from OCR)
                bounds = self._generate_mock_bounds(pii_type, len(text))
                
                pii_item = PIIItem(
                    type=pii_type,
                    confidence=0.85 + (hash(match.group()) % 15) / 100,  # Mock confidence 85-99%
                    bounds=bounds,
                    text="[REDACTED]"
                )
                detected_pii.append(pii_item)
        
        return detected_pii
    
    def _generate_mock_bounds(self, pii_type: str, text_length: int) -> BoundingBox:
        """Generate realistic bounding boxes for different PII types in ID documents"""
        # These coordinates are scaled for an 800x600 image and match typical Aadhaar card layouts
        base_coords = {
            'Full Name': (350, 332, 200, 25),  # Name area in Aadhaar cards
            'Date of Birth': (440, 375, 150, 20),  # DOB area 
            'Aadhaar Number': (350, 680, 400, 35),  # Bottom Aadhaar number area
            'Phone Number': (350, 400, 180, 18),  # Phone if present
            'Email Address': (350, 420, 250, 18),  # Email if present  
            'Address': (350, 440, 300, 60),  # Address area
            'PAN Number': (350, 360, 120, 20),  # PAN area
            'Photo': (220, 330, 120, 160)  # Photo area on left side
        }
        
        coords = base_coords.get(pii_type, (350, 300, 150, 25))
        
        # Add slight random variation for realism (±10 pixels)
        import random
        x_offset = random.randint(-10, 10)
        y_offset = random.randint(-5, 5)
        
        return BoundingBox(
            x=max(0, coords[0] + x_offset), 
            y=max(0, coords[1] + y_offset), 
            width=coords[2], 
            height=coords[3]
        )
    
    def extract_text_from_image(self, image: Image.Image) -> str:
        """
        Extract text from image using OCR.
        For this demo, we'll return mock text that contains common PII patterns.
        """
        # Mock extracted text with common ID document content
        mock_texts = [
            "Government of India Aadhaar Card John Doe DOB: 15/01/1985 4422 0594 6619 Phone: 9876543210 john.doe@email.com Address: 123 Main Street, New Delhi, 110001",
            "PERMANENT ACCOUNT NUMBER Jane Smith Father's Name: Robert Smith DOB: 22/03/1990 ABCDE1234F Phone: +91 8765432109",
            "Voter ID Card Michael Johnson S/O David Johnson 12/07/1988 Address: 456 Oak Avenue, Mumbai, Maharashtra 400001",
            "Driving License Sarah Wilson DOB: 05/11/1992 DL12345678901 Address: 789 Pine Road, Bangalore, Karnataka 560001"
        ]
        
        # Return a random mock text for demo purposes
        import random
        return mock_texts[random.randint(0, len(mock_texts) - 1)]
    
    def mask_pii_in_image(self, image: Image.Image, pii_items: List[PIIItem]) -> Image.Image:
        """Draw black rectangles over detected PII areas"""
        masked_image = image.copy()
        draw = ImageDraw.Draw(masked_image)
        
        for pii in pii_items:
            # Draw black rectangle
            left = pii.bounds.x
            top = pii.bounds.y
            right = left + pii.bounds.width
            bottom = top + pii.bounds.height
            
            draw.rectangle([left, top, right, bottom], fill="black", outline="red", width=2)
        
        return masked_image
    
    def process_image(self, image_bytes: bytes, filename: str) -> Tuple[List[PIIItem], Image.Image, int]:
        """Main processing pipeline"""
        start_time = time.time()
        
        try:
            # Load image
            image = Image.open(io.BytesIO(image_bytes))
            
            # Ensure image is in RGB mode
            if image.mode != 'RGB':
                image = image.convert('RGB')
            
            # Extract text (mock implementation)
            extracted_text = self.extract_text_from_image(image)
            logger.info(f"Extracted text: {extracted_text[:100]}...")
            
            # Detect PII in text
            detected_pii = self.detect_pii_in_text(extracted_text)
            logger.info(f"Detected {len(detected_pii)} PII items")
            
            # Create masked image
            masked_image = self.mask_pii_in_image(image, detected_pii)
            
            # Calculate processing time
            processing_time = int((time.time() - start_time) * 1000)
            
            return detected_pii, masked_image, processing_time
            
        except Exception as e:
            logger.error(f"Error processing image: {str(e)}")
            raise