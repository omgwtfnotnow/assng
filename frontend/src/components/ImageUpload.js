import React, { useCallback, useState } from "react";
import { Button } from "./ui/button";
import { Progress } from "./ui/progress";
import { Upload, X, FileCheck, Loader2 } from "lucide-react";
import { useToast } from "../hooks/use-toast";

const ImageUpload = ({ onImageUpload, onRemoveImage, isProcessing, hasImage }) => {
  const [dragActive, setDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const { toast } = useToast();

  const handleFiles = useCallback((files) => {
    const file = files[0];
    console.log('handleFiles called with:', file);
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid File Type",
        description: "Please upload an image file (JPG, PNG, GIF, etc.)",
        variant: "destructive"
      });
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "File Too Large",
        description: "Please upload an image smaller than 10MB",
        variant: "destructive"
      });
      return;
    }

    console.log('File validation passed, processing upload...');
    
    // Simulate upload progress
    setUploadProgress(0);
    const interval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 20;
      });
    }, 100);

    // Create image URL
    const imageUrl = URL.createObjectURL(file);
    console.log('Calling onImageUpload with:', { fileName: file.name, imageUrl });
    
    setTimeout(() => {
      onImageUpload(file, imageUrl);
      setUploadProgress(0);
    }, 600);
  }, [onImageUpload, toast]);

  const handleDrag = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFiles(e.dataTransfer.files);
    }
  }, [handleFiles]);

  const handleFileSelect = (e) => {
    console.log('handleFileSelect called:', e.target.files);
    if (e.target.files && e.target.files[0]) {
      handleFiles(e.target.files);
    }
  };

  if (hasImage) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3 p-4 bg-green-50 rounded-lg border border-green-200">
          <FileCheck className="h-5 w-5 text-green-600" />
          <span className="text-green-700 font-medium flex-1">Image uploaded successfully</span>
          {!isProcessing && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={onRemoveImage}
              className="text-red-600 hover:text-red-700 hover:bg-red-50"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
        
        {isProcessing && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Loader2 className="h-4 w-4 animate-spin" />
              Processing image for PII detection...
            </div>
            <Progress value={75} className="h-2" />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div
        className={`relative border-2 border-dashed rounded-lg p-8 text-center transition-all duration-200 ${
          dragActive 
            ? 'border-indigo-400 bg-indigo-50' 
            : 'border-gray-300 hover:border-gray-400'
        }`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input
          type="file"
          accept="image/*"
          onChange={handleFileSelect}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
        
        <div className="space-y-4">
          <div className="mx-auto w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center">
            <Upload className="h-6 w-6 text-gray-400" />
          </div>
          
          <div>
            <p className="text-lg font-medium text-gray-700 mb-1">
              Drop your image here
            </p>
            <p className="text-sm text-gray-500 mb-4">
              or click to browse files
            </p>
            <Button variant="outline" type="button">
              Select Image
            </Button>
          </div>
          
          <p className="text-xs text-gray-400">
            Supports JPG, PNG, GIF up to 10MB
          </p>
        </div>
      </div>

      {uploadProgress > 0 && uploadProgress < 100 && (
        <div className="space-y-2">
          <Progress value={uploadProgress} className="h-2" />
          <p className="text-sm text-gray-600 text-center">
            Uploading... {uploadProgress}%
          </p>
        </div>
      )}
    </div>
  );
};

export default ImageUpload;