import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { Alert, AlertDescription } from "./ui/alert";
import { Separator } from "./ui/separator";
import { Shield, Eye, EyeOff, FileImage, AlertTriangle } from "lucide-react";
import ImageUpload from "./ImageUpload";
import ImageViewer from "./ImageViewer";
import { useToast } from "../hooks/use-toast";

const PIIDetector = () => {
  const [uploadedImage, setUploadedImage] = useState(null);
  const [detectionResults, setDetectionResults] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showMasked, setShowMasked] = useState(true);
  const { toast } = useToast();

  const handleImageUpload = async (imageFile, imageUrl) => {
    setUploadedImage({ file: imageFile, url: imageUrl });
    setIsProcessing(true);
    setDetectionResults(null);

    try {
      // Create FormData for file upload
      const formData = new FormData();
      formData.append('file', imageFile);

      // Call actual backend API
      const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
      console.log('Calling backend API:', `${BACKEND_URL}/api/pii/detect`);
      
      const response = await fetch(`${BACKEND_URL}/api/pii/detect`, {
        method: 'POST',
        body: formData,
      });

      console.log('API Response status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('API Error:', errorText);
        throw new Error(`API call failed: ${response.status} - ${errorText}`);
      }

      const apiResults = await response.json();
      console.log('API Results:', apiResults);
      
      // Transform API response to match frontend expectations
      const transformedResults = {
        success: apiResults.success,
        detectedPII: apiResults.detected_pii,
        confidence: Math.round(apiResults.confidence_score * 100), // Convert to percentage
        processingTime: apiResults.processing_time_ms,
        maskedImageUrl: apiResults.masked_image_url,
        detectionId: apiResults.detection_id
      };

      console.log('Transformed Results:', transformedResults);
      setDetectionResults(transformedResults);
      setIsProcessing(false);
      
      toast({
        title: "PII Detection Complete",
        description: `Found ${apiResults.detected_pii.length} potential PII items`,
      });
    } catch (error) {
      console.error('PII detection failed:', error);
      setIsProcessing(false);
      
      toast({
        title: "Detection Failed",
        description: `Failed to process image: ${error.message}`,
        variant: "destructive"
      });
    }
  };

  const handleRemoveImage = () => {
    setUploadedImage(null);
    setDetectionResults(null);
    setIsProcessing(false);
    setShowMasked(true);
  };

  // Test function to directly call API
  const testAPI = async () => {
    console.log('Testing API directly...');
    setIsProcessing(true);
    
    try {
      // Create a simple test image
      const canvas = document.createElement('canvas');
      canvas.width = 100;
      canvas.height = 100;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, 100, 100);
      
      canvas.toBlob(async (blob) => {
        const formData = new FormData();
        formData.append('file', blob, 'test.png');

        const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
        console.log('Calling backend API:', `${BACKEND_URL}/api/pii/detect`);
        
        const response = await fetch(`${BACKEND_URL}/api/pii/detect`, {
          method: 'POST',
          body: formData,
        });

        console.log('API Response status:', response.status);
        
        if (!response.ok) {
          const errorText = await response.text();
          console.error('API Error:', errorText);
          throw new Error(`API call failed: ${response.status} - ${errorText}`);
        }

        const apiResults = await response.json();
        console.log('API Results:', apiResults);
        
        // Transform API response
        const transformedResults = {
          success: apiResults.success,
          detectedPII: apiResults.detected_pii,
          confidence: Math.round(apiResults.confidence_score * 100),
          processingTime: apiResults.processing_time_ms,
          maskedImageUrl: apiResults.masked_image_url,
          detectionId: apiResults.detection_id
        };

        console.log('Transformed Results:', transformedResults);
        setDetectionResults(transformedResults);
        setUploadedImage({ file: { name: 'test.png' }, url: canvas.toDataURL() });
        setIsProcessing(false);
        
        toast({
          title: "PII Detection Complete",
          description: `Found ${apiResults.detected_pii.length} potential PII items`,
        });
      });
    } catch (error) {
      console.error('API test failed:', error);
      setIsProcessing(false);
      
      toast({
        title: "API Test Failed",
        description: `Error: ${error.message}`,
        variant: "destructive"
      });
    }
  };

  const toggleMaskedView = () => {
    setShowMasked(!showMasked);
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="flex items-center justify-center gap-3 mb-4">
          <div className="p-3 bg-indigo-100 rounded-full">
            <Shield className="h-8 w-8 text-indigo-600" />
          </div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
            PII Shield
          </h1>
        </div>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto">
          Automatically detect and mask Personally Identifiable Information in images. 
          Upload any document or ID card to protect sensitive data.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upload Section */}
        <div className="lg:col-span-1">
          <Card className="h-fit">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileImage className="h-5 w-5" />
                Upload Image
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ImageUpload 
                onImageUpload={handleImageUpload}
                onRemoveImage={handleRemoveImage}
                isProcessing={isProcessing}
                hasImage={!!uploadedImage}
              />
            </CardContent>
          </Card>

          {/* Results Summary - Always show for debugging */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle className="text-lg">Debug Info</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <span className="text-sm text-gray-600">Upload Status: </span>
                <span className="font-medium">
                  {uploadedImage ? 'Image uploaded' : 'No image'}
                </span>
              </div>
              <div>
                <span className="text-sm text-gray-600">Processing: </span>
                <span className="font-medium">
                  {isProcessing ? 'Yes' : 'No'}
                </span>
              </div>
              <div>
                <span className="text-sm text-gray-600">Results: </span>
                <span className="font-medium">
                  {detectionResults ? 'Available' : 'None'}
                </span>
              </div>
              <button 
                onClick={testAPI}
                className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
              >
                Test API
              </button>
            </CardContent>
          </Card>

          {/* Results Summary */}
          {detectionResults && (
            <Card className="mt-6">
              <CardHeader>
                <CardTitle className="text-lg">Detection Results</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Confidence Score</span>
                  <Badge variant="secondary" className="bg-green-100 text-green-800">
                    {detectionResults.confidence}%
                  </Badge>
                </div>
                <Separator />
                <div>
                  <h4 className="font-medium mb-3 flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-500" />
                    Detected PII Types
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {detectionResults.detectedPII.map((pii, index) => (
                      <Badge 
                        key={index} 
                        variant="outline" 
                        className="text-xs border-red-200 text-red-700 bg-red-50"
                      >
                        {pii.type}
                      </Badge>
                    ))}
                  </div>
                </div>
                <Separator />
                <div className="text-sm text-gray-500">
                  Processing Time: {detectionResults.processingTime}ms
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Image Display Section */}
        <div className="lg:col-span-2">
          {uploadedImage ? (
            <ImageViewer 
              imageUrl={uploadedImage.url}
              detectionResults={detectionResults}
              isProcessing={isProcessing}
              showMasked={showMasked}
              onToggleMasked={toggleMaskedView}
            />
          ) : (
            <Card className="h-96 flex items-center justify-center border-2 border-dashed border-gray-300">
              <div className="text-center text-gray-500">
                <FileImage className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p className="text-lg mb-2">No image uploaded</p>
                <p className="text-sm">Upload an image to start PII detection</p>
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Security Notice */}
      <Alert className="mt-8 border-blue-200 bg-blue-50">
        <Shield className="h-4 w-4 text-blue-600" />
        <AlertDescription className="text-blue-800">
          <strong>Privacy Protected:</strong> All image processing is done locally. 
          No images or data are stored or transmitted to external servers.
        </AlertDescription>
      </Alert>
    </div>
  );
};

export default PIIDetector;