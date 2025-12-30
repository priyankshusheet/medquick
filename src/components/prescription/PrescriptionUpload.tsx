
import React, { useState, useRef } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from '@/components/ui/sonner';
import { Camera, FileText } from 'lucide-react';

type PrescriptionUploadProps = {
  onUpload: (imageUrl: string) => void;
};

const PrescriptionUpload: React.FC<PrescriptionUploadProps> = ({ onUpload }) => {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp', 'application/pdf'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Only PNG, JPEG, WEBP images and PDF files are allowed');
      return;
    }

    if (file.size > 5 * 1024 * 1024) { // 5MB limit
      toast.error('File size should be less than 5MB');
      return;
    }

    setIsUploading(true);

    // Create a preview if it's an image
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
        
        // Simulate upload delay
        setTimeout(() => {
          setIsUploading(false);
          onUpload(reader.result as string);
          toast.success('Prescription uploaded successfully');
        }, 1500);
      };
      reader.readAsDataURL(file);
    } else {
      // For PDF files
      setImagePreview(null);
      
      // Simulate upload delay
      setTimeout(() => {
        setIsUploading(false);
        // Use a placeholder for PDFs in a real app you'd upload to storage
        onUpload('prescription-pdf-' + Date.now());
        toast.success('Prescription uploaded successfully');
      }, 1500);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const handleCameraCapture = async () => {
    // Check if device has camera access
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast.error('Camera access is not supported by this device');
      return;
    }

    try {
      setIsUploading(true);
      
      // In a real app, you would implement camera capture
      // For this demo, we'll simulate a camera capture
      setTimeout(() => {
        // Mock camera capture with a placeholder image
        const mockImageUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
        setImagePreview(mockImageUrl);
        setIsUploading(false);
        onUpload(mockImageUrl);
        toast.success('Prescription captured and uploaded');
      }, 1500);
    } catch (error) {
      toast.error('Failed to access camera');
      setIsUploading(false);
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="text-xl">Upload Prescription</CardTitle>
        <CardDescription>
          Please upload a clear image of your prescription
        </CardDescription>
      </CardHeader>
      <CardContent>
        <input
          type="file"
          ref={fileInputRef}
          className="hidden"
          accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp,application/pdf"
          onChange={handleFileChange}
        />

        <div className="flex flex-col items-center gap-4">
          <div className="grid grid-cols-2 gap-4 w-full">
            <Button
              type="button"
              onClick={triggerFileInput}
              className="flex items-center gap-2"
              disabled={isUploading}
            >
              <FileText className="h-4 w-4" />
              Choose File
            </Button>
            <Button
              type="button"
              onClick={handleCameraCapture}
              className="flex items-center gap-2"
              disabled={isUploading}
            >
              <Camera className="h-4 w-4" />
              Take Photo
            </Button>
          </div>

          {imagePreview ? (
            <div className="mt-4 w-full">
              <div className="border rounded-md p-2">
                <img 
                  src={imagePreview} 
                  alt="Prescription preview" 
                  className="w-full h-auto max-h-64 object-contain rounded"
                />
              </div>
              <p className="text-sm text-center mt-2 text-green-600">Prescription uploaded</p>
            </div>
          ) : (
            <div className="border-2 border-dashed border-gray-300 rounded-md p-8 w-full text-center mt-4">
              <FileText className="h-12 w-12 mx-auto text-gray-400" />
              <p className="mt-2 text-sm text-gray-500">
                {isUploading ? 'Processing...' : 'Images (PNG, JPG, WEBP) or PDF up to 5MB'}
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default PrescriptionUpload;
