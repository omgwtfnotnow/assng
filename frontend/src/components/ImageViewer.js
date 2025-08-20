import React, { useRef, useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Skeleton } from "./ui/skeleton";
import { Eye, EyeOff, Download, Loader2, ImageIcon } from "lucide-react";

const ImageViewer = ({ 
  imageUrl, 
  detectionResults, 
  isProcessing, 
  showMasked, 
  onToggleMasked 
}) => {
  const canvasRef = useRef(null);
  const imageRef = useRef(null);
  const [imageDimensions, setImageDimensions] = useState({ width: 0, height: 0 });
  const [canvasReady, setCanvasReady] = useState(false);

  // Use backend masked image URL if available, otherwise fall back to canvas masking
  const displayImageUrl = showMasked && detectionResults?.maskedImageUrl 
    ? `${process.env.REACT_APP_BACKEND_URL}${detectionResults.maskedImageUrl}`
    : imageUrl;

  useEffect(() => {
    if (showMasked && detectionResults?.maskedImageUrl) {
      // Use backend-generated masked image
      return;
    }
    
    // Fallback to canvas-based masking for local display
    const img = new Image();
    img.onload = () => {
      setImageDimensions({ width: img.width, height: img.height });
      setCanvasReady(true);
      drawImageWithMasks();
    };
    img.src = imageUrl;
  }, [imageUrl]);

  useEffect(() => {
    if (canvasReady && detectionResults && !detectionResults.maskedImageUrl) {
      drawImageWithMasks();
    }
  }, [showMasked, detectionResults, canvasReady]);

  const drawImageWithMasks = () => {
    const canvas = canvasRef.current;
    const img = imageRef.current;
    
    if (!canvas || !img || !canvasReady) return;

    const ctx = canvas.getContext('2d');
    const containerWidth = canvas.parentElement.clientWidth - 32; // Account for padding
    const maxHeight = 500;
    
    // Calculate display dimensions while maintaining aspect ratio
    let displayWidth = containerWidth;
    let displayHeight = (imageDimensions.height * displayWidth) / imageDimensions.width;
    
    if (displayHeight > maxHeight) {
      displayHeight = maxHeight;
      displayWidth = (imageDimensions.width * displayHeight) / imageDimensions.height;
    }
    
    canvas.width = displayWidth;
    canvas.height = displayHeight;
    
    // Draw the image
    ctx.drawImage(img, 0, 0, displayWidth, displayHeight);
    
    // Draw masks if showing masked version and detection results exist
    if (showMasked && detectionResults && detectionResults.detectedPII) {
      detectionResults.detectedPII.forEach(pii => {
        const scaleX = displayWidth / imageDimensions.width;
        const scaleY = displayHeight / imageDimensions.height;
        
        const x = pii.bounds.x * scaleX;
        const y = pii.bounds.y * scaleY;
        const width = pii.bounds.width * scaleX;
        const height = pii.bounds.height * scaleY;
        
        // Draw black rectangle mask with rounded corners
        ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
        ctx.fillRect(x, y, width, height);
        
        // Add a red border to highlight masked areas
        ctx.strokeStyle = 'rgba(220, 38, 38, 0.8)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, width, height);
        
        // Add PII type label
        ctx.font = '12px Arial';
        ctx.fillStyle = 'rgba(220, 38, 38, 1)';
        ctx.fillText(pii.type, x, y - 5);
      });
    }
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const link = document.createElement('a');
    link.download = showMasked ? 'masked-image.png' : 'original-image.png';
    link.href = canvas.toDataURL();
    link.click();
  };

  return (
    <Card className="h-fit">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <ImageIcon className="h-5 w-5" />
            Image Analysis
            {detectionResults && (
              <Badge variant="secondary" className="ml-2">
                {detectionResults.detectedPII.length} PII items found
              </Badge>
            )}
          </CardTitle>
          
          <div className="flex items-center gap-2">
            {detectionResults && (
              <>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={onToggleMasked}
                  className="flex items-center gap-2"
                >
                  {showMasked ? (
                    <>
                      <EyeOff className="h-4 w-4" />
                      Show Original
                    </>
                  ) : (
                    <>
                      <Eye className="h-4 w-4" />
                      Show Masked
                    </>
                  )}
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={handleDownload}
                  className="flex items-center gap-2"
                >
                  <Download className="h-4 w-4" />
                  Download
                </Button>
              </>
            )}
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        <div className="space-y-4">
          {/* Status indicator */}
          <div className="flex items-center gap-2 text-sm">
            {isProcessing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
                <span className="text-blue-600">Analyzing image for PII...</span>
              </>
            ) : detectionResults ? (
              <>
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span className="text-green-600">
                  Analysis complete - {showMasked ? 'Masked' : 'Original'} view
                </span>
              </>
            ) : (
              <>
                <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                <span className="text-gray-500">Ready for analysis</span>
              </>
            )}
          </div>

          {/* Image display */}
          <div className="relative bg-gray-50 rounded-lg overflow-hidden">
            {isProcessing ? (
              <div className="space-y-3">
                <Skeleton className="w-full h-64" />
                <div className="px-4 pb-4 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              </div>
            ) : (
              <>
                {/* Use backend masked image or original image */}
                {showMasked && detectionResults?.maskedImageUrl ? (
                  <img 
                    src={displayImageUrl}
                    alt="Masked" 
                    className="w-full h-auto max-h-[500px] object-contain"
                  />
                ) : (
                  <>
                    <img 
                      ref={imageRef}
                      src={imageUrl} 
                      alt="Original" 
                      className={showMasked && detectionResults && !detectionResults.maskedImageUrl ? "hidden" : "w-full h-auto max-h-[500px] object-contain"}
                    />
                    {/* Fallback canvas for local masking */}
                    {showMasked && detectionResults && !detectionResults.maskedImageUrl && (
                      <canvas 
                        ref={canvasRef}
                        className="w-full h-auto max-h-[500px] object-contain"
                      />
                    )}
                  </>
                )}
                
                {detectionResults && showMasked && (
                  <div className="absolute top-4 left-4">
                    <Badge className="bg-red-600 hover:bg-red-700">
                      PII Masked
                    </Badge>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Detection summary */}
          {detectionResults && !isProcessing && (
            <div className="bg-gray-50 rounded-lg p-4 text-sm">
              <p className="text-gray-700 mb-2">
                <strong>Detection Summary:</strong> Found {detectionResults.detectedPII.length} PII items 
                with {detectionResults.confidence}% confidence.
              </p>
              <div className="flex flex-wrap gap-2">
                {detectionResults.detectedPII.map((pii, index) => (
                  <span key={index} className="text-red-700 bg-red-100 px-2 py-1 rounded text-xs">
                    {pii.type} ({Math.round(pii.confidence * 100)}%)
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default ImageViewer;