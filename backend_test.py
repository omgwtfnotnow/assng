#!/usr/bin/env python3
"""
Backend API Test Suite for PII Detection System
Tests all PII detection endpoints with comprehensive scenarios
"""

import requests
import json
import time
import io
from PIL import Image
import os
import sys

# Get backend URL from frontend .env file
def get_backend_url():
    try:
        with open('/app/frontend/.env', 'r') as f:
            for line in f:
                if line.startswith('REACT_APP_BACKEND_URL='):
                    return line.split('=', 1)[1].strip()
    except Exception as e:
        print(f"Error reading backend URL: {e}")
        return None

BACKEND_URL = get_backend_url()
if not BACKEND_URL:
    print("ERROR: Could not get backend URL from frontend/.env")
    sys.exit(1)

API_BASE = f"{BACKEND_URL}/api"
print(f"Testing backend at: {API_BASE}")

class PIIDetectionTester:
    def __init__(self):
        self.session = requests.Session()
        self.detection_ids = []  # Track created detection IDs for cleanup
        
    def create_test_image(self, width=800, height=600, format='PNG'):
        """Create a test image with some text-like content"""
        image = Image.new('RGB', (width, height), color='white')
        # Save to bytes
        img_byte_arr = io.BytesIO()
        image.save(img_byte_arr, format=format)
        img_byte_arr.seek(0)
        return img_byte_arr.getvalue()
    
    def create_large_test_image(self):
        """Create a large test image (>10MB) for size limit testing"""
        # Create a very large image that will definitely be >10MB
        image = Image.new('RGB', (6000, 6000), color='white')
        img_byte_arr = io.BytesIO()
        image.save(img_byte_arr, format='PNG', optimize=False, compress_level=0)
        img_byte_arr.seek(0)
        return img_byte_arr.getvalue()
    
    def test_health_check(self):
        """Test the basic health check endpoint"""
        print("\n=== Testing Health Check Endpoint ===")
        try:
            response = self.session.get(f"{API_BASE}/")
            print(f"Status Code: {response.status_code}")
            print(f"Response: {response.json()}")
            
            if response.status_code == 200:
                data = response.json()
                if data.get("message") == "PII Detection API is running":
                    print("✅ Health check passed")
                    return True
                else:
                    print("❌ Health check failed - unexpected message")
                    return False
            else:
                print("❌ Health check failed - wrong status code")
                return False
                
        except Exception as e:
            print(f"❌ Health check failed with error: {e}")
            return False
    
    def test_pii_detection_success(self):
        """Test successful PII detection with valid image"""
        print("\n=== Testing PII Detection - Success Case ===")
        try:
            # Create test image
            image_data = self.create_test_image()
            
            # Prepare file upload
            files = {
                'file': ('test_image.png', image_data, 'image/png')
            }
            
            response = self.session.post(f"{API_BASE}/pii/detect", files=files)
            print(f"Status Code: {response.status_code}")
            
            if response.status_code == 200:
                data = response.json()
                print(f"Response keys: {list(data.keys())}")
                
                # Validate response structure
                required_fields = ['success', 'detection_id', 'detected_pii', 'masked_image_url', 'processing_time_ms', 'confidence_score']
                missing_fields = [field for field in required_fields if field not in data]
                
                if missing_fields:
                    print(f"❌ Missing required fields: {missing_fields}")
                    return False, None
                
                if not data['success']:
                    print("❌ Detection marked as unsuccessful")
                    return False, None
                
                detection_id = data['detection_id']
                self.detection_ids.append(detection_id)
                
                print(f"✅ PII detection successful")
                print(f"   Detection ID: {detection_id}")
                print(f"   Detected PII count: {len(data['detected_pii'])}")
                print(f"   Processing time: {data['processing_time_ms']}ms")
                print(f"   Confidence score: {data['confidence_score']}")
                print(f"   Masked image URL: {data['masked_image_url']}")
                
                # Validate detected PII structure if any found
                if data['detected_pii']:
                    pii_item = data['detected_pii'][0]
                    pii_required_fields = ['id', 'type', 'confidence', 'bounds', 'text']
                    pii_missing = [field for field in pii_required_fields if field not in pii_item]
                    if pii_missing:
                        print(f"❌ PII item missing fields: {pii_missing}")
                        return False, None
                    
                    # Validate bounds structure
                    bounds = pii_item['bounds']
                    bounds_required = ['x', 'y', 'width', 'height']
                    bounds_missing = [field for field in bounds_required if field not in bounds]
                    if bounds_missing:
                        print(f"❌ Bounds missing fields: {bounds_missing}")
                        return False, None
                
                return True, detection_id
            else:
                print(f"❌ PII detection failed with status {response.status_code}")
                print(f"Response: {response.text}")
                return False, None
                
        except Exception as e:
            print(f"❌ PII detection failed with error: {e}")
            return False, None
    
    def test_pii_detection_invalid_file(self):
        """Test PII detection with invalid file type"""
        print("\n=== Testing PII Detection - Invalid File Type ===")
        try:
            # Create a text file instead of image
            text_data = b"This is not an image file"
            
            files = {
                'file': ('test.txt', text_data, 'text/plain')
            }
            
            response = self.session.post(f"{API_BASE}/pii/detect", files=files)
            print(f"Status Code: {response.status_code}")
            
            if response.status_code == 400:
                print("✅ Invalid file type correctly rejected")
                return True
            else:
                print(f"❌ Expected 400 status code, got {response.status_code}")
                return False
                
        except Exception as e:
            print(f"❌ Invalid file test failed with error: {e}")
            return False
    
    def test_pii_detection_large_file(self):
        """Test PII detection with file size limit"""
        print("\n=== Testing PII Detection - Large File Size ===")
        try:
            # Create large image (>10MB)
            image_data = self.create_large_test_image()
            print(f"Created test image of size: {len(image_data)} bytes")
            
            files = {
                'file': ('large_image.png', image_data, 'image/png')
            }
            
            response = self.session.post(f"{API_BASE}/pii/detect", files=files)
            print(f"Status Code: {response.status_code}")
            
            if response.status_code == 400:
                print("✅ Large file correctly rejected")
                return True
            else:
                print(f"❌ Expected 400 status code for large file, got {response.status_code}")
                return False
                
        except Exception as e:
            print(f"❌ Large file test failed with error: {e}")
            return False
    
    def test_get_masked_image(self, detection_id):
        """Test downloading masked image"""
        print("\n=== Testing Get Masked Image ===")
        try:
            response = self.session.get(f"{API_BASE}/pii/masked/{detection_id}")
            print(f"Status Code: {response.status_code}")
            
            if response.status_code == 200:
                # Check content type
                content_type = response.headers.get('content-type', '')
                if 'image/png' in content_type:
                    print(f"✅ Masked image retrieved successfully")
                    print(f"   Content-Type: {content_type}")
                    print(f"   Content-Length: {len(response.content)} bytes")
                    return True
                else:
                    print(f"❌ Wrong content type: {content_type}")
                    return False
            else:
                print(f"❌ Failed to get masked image: {response.status_code}")
                return False
                
        except Exception as e:
            print(f"❌ Get masked image failed with error: {e}")
            return False
    
    def test_get_masked_image_not_found(self):
        """Test getting masked image with invalid detection ID"""
        print("\n=== Testing Get Masked Image - Not Found ===")
        try:
            fake_id = "non-existent-id"
            response = self.session.get(f"{API_BASE}/pii/masked/{fake_id}")
            print(f"Status Code: {response.status_code}")
            
            if response.status_code == 404:
                print("✅ Non-existent masked image correctly returns 404")
                return True
            else:
                print(f"❌ Expected 404 status code, got {response.status_code}")
                return False
                
        except Exception as e:
            print(f"❌ Masked image not found test failed with error: {e}")
            return False
    
    def test_get_detection_results(self, detection_id):
        """Test getting detection results"""
        print("\n=== Testing Get Detection Results ===")
        try:
            response = self.session.get(f"{API_BASE}/pii/results/{detection_id}")
            print(f"Status Code: {response.status_code}")
            
            if response.status_code == 200:
                data = response.json()
                print(f"Response keys: {list(data.keys())}")
                
                # Validate response structure
                required_fields = ['success', 'detection_id', 'original_filename', 'detected_pii', 'confidence_score', 'processing_time_ms']
                missing_fields = [field for field in required_fields if field not in data]
                
                if missing_fields:
                    print(f"❌ Missing required fields: {missing_fields}")
                    return False
                
                print(f"✅ Detection results retrieved successfully")
                print(f"   Detection ID: {data['detection_id']}")
                print(f"   Original filename: {data['original_filename']}")
                print(f"   PII count: {len(data['detected_pii'])}")
                return True
            else:
                print(f"❌ Failed to get detection results: {response.status_code}")
                return False
                
        except Exception as e:
            print(f"❌ Get detection results failed with error: {e}")
            return False
    
    def test_get_detection_results_not_found(self):
        """Test getting detection results with invalid ID"""
        print("\n=== Testing Get Detection Results - Not Found ===")
        try:
            fake_id = "non-existent-id"
            response = self.session.get(f"{API_BASE}/pii/results/{fake_id}")
            print(f"Status Code: {response.status_code}")
            
            if response.status_code == 404:
                print("✅ Non-existent detection results correctly returns 404")
                return True
            else:
                print(f"❌ Expected 404 status code, got {response.status_code}")
                return False
                
        except Exception as e:
            print(f"❌ Detection results not found test failed with error: {e}")
            return False
    
    def test_cleanup_detection(self, detection_id):
        """Test cleaning up detection data"""
        print("\n=== Testing Cleanup Detection ===")
        try:
            response = self.session.delete(f"{API_BASE}/pii/cleanup/{detection_id}")
            print(f"Status Code: {response.status_code}")
            
            if response.status_code == 200:
                data = response.json()
                if "message" in data and "cleaned up" in data["message"].lower():
                    print("✅ Detection data cleaned up successfully")
                    return True
                else:
                    print(f"❌ Unexpected cleanup response: {data}")
                    return False
            else:
                print(f"❌ Failed to cleanup detection: {response.status_code}")
                return False
                
        except Exception as e:
            print(f"❌ Cleanup detection failed with error: {e}")
            return False
    
    def test_cleanup_detection_not_found(self):
        """Test cleaning up non-existent detection"""
        print("\n=== Testing Cleanup Detection - Not Found ===")
        try:
            fake_id = "non-existent-id"
            response = self.session.delete(f"{API_BASE}/pii/cleanup/{fake_id}")
            print(f"Status Code: {response.status_code}")
            
            if response.status_code == 404:
                print("✅ Non-existent detection cleanup correctly returns 404")
                return True
            else:
                print(f"❌ Expected 404 status code, got {response.status_code}")
                return False
                
        except Exception as e:
            print(f"❌ Cleanup not found test failed with error: {e}")
            return False
    
    def test_data_persistence_after_cleanup(self, detection_id):
        """Test that data is actually removed after cleanup"""
        print("\n=== Testing Data Persistence After Cleanup ===")
        try:
            # Try to access results after cleanup
            response = self.session.get(f"{API_BASE}/pii/results/{detection_id}")
            
            if response.status_code == 404:
                print("✅ Detection results properly removed after cleanup")
                
                # Try to access masked image after cleanup
                response = self.session.get(f"{API_BASE}/pii/masked/{detection_id}")
                if response.status_code == 404:
                    print("✅ Masked image properly removed after cleanup")
                    return True
                else:
                    print(f"❌ Masked image still accessible after cleanup: {response.status_code}")
                    return False
            else:
                print(f"❌ Detection results still accessible after cleanup: {response.status_code}")
                return False
                
        except Exception as e:
            print(f"❌ Data persistence test failed with error: {e}")
            return False
    
    def run_all_tests(self):
        """Run all test cases"""
        print("🚀 Starting PII Detection Backend API Tests")
        print("=" * 60)
        
        results = {}
        
        # Test 1: Health check
        results['health_check'] = self.test_health_check()
        
        # Test 2: Successful PII detection
        success, detection_id = self.test_pii_detection_success()
        results['pii_detection_success'] = success
        
        if success and detection_id:
            # Test 3: Get masked image
            results['get_masked_image'] = self.test_get_masked_image(detection_id)
            
            # Test 4: Get detection results
            results['get_detection_results'] = self.test_get_detection_results(detection_id)
            
            # Test 5: Cleanup detection
            results['cleanup_detection'] = self.test_cleanup_detection(detection_id)
            
            # Test 6: Verify data removed after cleanup
            results['data_persistence_after_cleanup'] = self.test_data_persistence_after_cleanup(detection_id)
        
        # Test 7: Invalid file type
        results['invalid_file_type'] = self.test_pii_detection_invalid_file()
        
        # Test 8: Large file size
        results['large_file_size'] = self.test_pii_detection_large_file()
        
        # Test 9: Not found cases
        results['masked_image_not_found'] = self.test_get_masked_image_not_found()
        results['detection_results_not_found'] = self.test_get_detection_results_not_found()
        results['cleanup_not_found'] = self.test_cleanup_detection_not_found()
        
        # Print summary
        print("\n" + "=" * 60)
        print("🏁 TEST SUMMARY")
        print("=" * 60)
        
        passed = 0
        total = len(results)
        
        for test_name, result in results.items():
            status = "✅ PASS" if result else "❌ FAIL"
            print(f"{test_name:<35} {status}")
            if result:
                passed += 1
        
        print("-" * 60)
        print(f"Total: {passed}/{total} tests passed")
        
        if passed == total:
            print("🎉 All tests passed!")
            return True
        else:
            print("⚠️  Some tests failed!")
            return False

def main():
    """Main test execution"""
    tester = PIIDetectionTester()
    success = tester.run_all_tests()
    
    if success:
        print("\n✅ Backend API testing completed successfully!")
        return 0
    else:
        print("\n❌ Backend API testing completed with failures!")
        return 1

if __name__ == "__main__":
    exit(main())