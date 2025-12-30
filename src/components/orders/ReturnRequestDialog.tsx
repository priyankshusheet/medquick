
import React, { useState, useRef } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useOrders } from '@/contexts/OrderContext';
import { toast } from '@/components/ui/sonner';
import { 
  Upload, 
  X, 
  Camera, 
  AlertCircle, 
  Package, 
  RefreshCw,
  Clock,
  CheckCircle2,
  Loader2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';

interface ReturnRequestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderId: string;
  orderNumber?: string;
  items?: Array<{ id: string; name: string; quantity: number; batch_id?: string }>;
  deliveredAt?: string;
}

const RETURN_REASONS = [
  { value: 'damaged', label: 'Damaged/Broken Product' },
  { value: 'wrong_item', label: 'Wrong Item Received' },
  { value: 'expired', label: 'Expired Product' },
  { value: 'quality_issue', label: 'Quality Issue' },
  { value: 'missing_items', label: 'Missing Items' },
  { value: 'changed_mind', label: 'Changed My Mind' },
  { value: 'other', label: 'Other' },
];

export const ReturnRequestDialog: React.FC<ReturnRequestDialogProps> = ({
  open,
  onOpenChange,
  orderId,
  orderNumber,
  items = [],
  deliveredAt,
}) => {
  const { canRequestReturn, createReturnRequest } = useOrders();
  const [returnType, setReturnType] = useState<'return' | 'replace'>('return');
  const [reasonCategory, setReasonCategory] = useState('');
  const [reason, setReason] = useState('');
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Calculate time remaining for return window
  const getTimeRemaining = () => {
    if (!deliveredAt) return null;
    const deliveryDate = new Date(deliveredAt);
    const deadline = new Date(deliveryDate.getTime() + 48 * 60 * 60 * 1000);
    const now = new Date();
    const hoursRemaining = Math.max(0, (deadline.getTime() - now.getTime()) / (1000 * 60 * 60));
    
    if (hoursRemaining <= 0) return { expired: true, hours: 0 };
    return { 
      expired: false, 
      hours: Math.floor(hoursRemaining),
      minutes: Math.floor((hoursRemaining % 1) * 60)
    };
  };

  const timeRemaining = getTimeRemaining();
  const canReturn = canRequestReturn(orderId);

  // Handle file selection
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;
    
    const newPhotos = [...photos, ...Array.from(files)].slice(0, 5);
    setPhotos(newPhotos);
    
    // Create preview URLs
    const previews = newPhotos.map(file => URL.createObjectURL(file));
    setPhotoUrls(previews);
  };

  // Handle drag and drop
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = e.dataTransfer.files;
    if (!files) return;
    
    const imageFiles = Array.from(files).filter(file => 
      file.type.startsWith('image/')
    );
    
    const newPhotos = [...photos, ...imageFiles].slice(0, 5);
    setPhotos(newPhotos);
    
    const previews = newPhotos.map(file => URL.createObjectURL(file));
    setPhotoUrls(previews);
  };

  const removePhoto = (index: number) => {
    const newPhotos = photos.filter((_, i) => i !== index);
    const newUrls = photoUrls.filter((_, i) => i !== index);
    setPhotos(newPhotos);
    setPhotoUrls(newUrls);
  };

  const toggleItemSelection = (itemId: string) => {
    const newSelected = new Set(selectedItems);
    if (newSelected.has(itemId)) {
      newSelected.delete(itemId);
    } else {
      newSelected.add(itemId);
    }
    setSelectedItems(newSelected);
  };

  const uploadPhotosToStorage = async (): Promise<string[]> => {
    const uploadedUrls: string[] = [];
    
    for (const photo of photos) {
      const fileName = `returns/${orderId}/${Date.now()}-${photo.name}`;
      
      try {
        const { data, error } = await supabase.storage
          .from('prescriptions')
          .upload(fileName, photo, {
            cacheControl: '3600',
            upsert: false
          });

        if (error) {
          console.error('Upload error:', error);
          // Use data URL as fallback
          const reader = new FileReader();
          const dataUrl = await new Promise<string>((resolve) => {
            reader.onloadend = () => resolve(reader.result as string);
            reader.readAsDataURL(photo);
          });
          uploadedUrls.push(dataUrl);
        } else {
          const { data: { publicUrl } } = supabase.storage
            .from('prescriptions')
            .getPublicUrl(data.path);
          uploadedUrls.push(publicUrl);
        }
      } catch (e) {
        // Fallback to data URL
        const reader = new FileReader();
        const dataUrl = await new Promise<string>((resolve) => {
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(photo);
        });
        uploadedUrls.push(dataUrl);
      }
    }

    return uploadedUrls;
  };

  const handleSubmit = async () => {
    if (!reasonCategory) {
      toast.error('Please select a reason for return');
      return;
    }

    if (photos.length === 0) {
      toast.error('Please upload at least one photo of the items');
      return;
    }

    if (items.length > 0 && selectedItems.size === 0) {
      toast.error('Please select at least one item to return');
      return;
    }

    setIsSubmitting(true);
    setIsUploading(true);

    try {
      // Upload photos
      const uploadedUrls = await uploadPhotosToStorage();
      setIsUploading(false);

      // Create return request
      const returnItems = items
        .filter(item => selectedItems.has(item.id))
        .map(item => ({
          item_id: item.id,
          batch_id: item.batch_id || '',
          quantity: item.quantity,
          reason: reasonCategory
        }));

      const result = await createReturnRequest({
        orderId,
        returnType,
        reason,
        reasonCategory,
        photoUrls: uploadedUrls,
        items: returnItems.length > 0 ? returnItems : [{ item_id: 'all', batch_id: '', quantity: 1, reason: reasonCategory }],
        additionalNotes: reason
      });

      if (result) {
        toast.success('Return request submitted successfully!');
        onOpenChange(false);
        // Reset form
        setReturnType('return');
        setReasonCategory('');
        setReason('');
        setPhotos([]);
        setPhotoUrls([]);
        setSelectedItems(new Set());
      }
    } catch (error) {
      console.error('Error submitting return request:', error);
      toast.error('Failed to submit return request');
    } finally {
      setIsSubmitting(false);
      setIsUploading(false);
    }
  };

  if (!canReturn && open) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-500">
              <AlertCircle className="w-5 h-5" />
              Return Window Expired
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-muted-foreground">
              The return window for this order has expired. Returns and replacements 
              can only be requested within 48 hours of delivery.
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              If you have concerns about your order, please contact customer support.
            </p>
          </div>
          <DialogFooter>
            <Button onClick={() => onOpenChange(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="w-5 h-5" />
            Request Return / Replacement
          </DialogTitle>
          <DialogDescription>
            Order {orderNumber || orderId}
          </DialogDescription>
        </DialogHeader>

        {/* Time Remaining Alert */}
        {timeRemaining && !timeRemaining.expired && (
          <Alert className="bg-amber-50 dark:bg-amber-950/20 border-amber-200">
            <Clock className="w-4 h-4 text-amber-600" />
            <AlertDescription className="text-amber-700 dark:text-amber-400">
              <strong>{timeRemaining.hours}h {timeRemaining.minutes}m</strong> remaining to request return/replacement
            </AlertDescription>
          </Alert>
        )}

        <div className="space-y-6 py-4">
          {/* Return Type Selection */}
          <div className="space-y-3">
            <Label className="text-base font-medium">What would you like to do?</Label>
            <RadioGroup
              value={returnType}
              onValueChange={(value) => setReturnType(value as 'return' | 'replace')}
              className="grid grid-cols-2 gap-4"
            >
              <Label
                htmlFor="return"
                className={cn(
                  "flex items-center gap-3 p-4 border rounded-lg cursor-pointer transition-all",
                  returnType === 'return' 
                    ? "border-primary bg-primary/5" 
                    : "border-muted hover:border-primary/50"
                )}
              >
                <RadioGroupItem value="return" id="return" />
                <div>
                  <div className="font-medium flex items-center gap-2">
                    <Package className="w-4 h-4" />
                    Return
                  </div>
                  <p className="text-sm text-muted-foreground">Get a refund</p>
                </div>
              </Label>
              <Label
                htmlFor="replace"
                className={cn(
                  "flex items-center gap-3 p-4 border rounded-lg cursor-pointer transition-all",
                  returnType === 'replace' 
                    ? "border-primary bg-primary/5" 
                    : "border-muted hover:border-primary/50"
                )}
              >
                <RadioGroupItem value="replace" id="replace" />
                <div>
                  <div className="font-medium flex items-center gap-2">
                    <RefreshCw className="w-4 h-4" />
                    Replace
                  </div>
                  <p className="text-sm text-muted-foreground">Get new items</p>
                </div>
              </Label>
            </RadioGroup>
          </div>

          {/* Item Selection (if items available) */}
          {items.length > 0 && (
            <div className="space-y-3">
              <Label className="text-base font-medium">Select items to {returnType}</Label>
              <div className="space-y-2">
                {items.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => toggleItemSelection(item.id)}
                    className={cn(
                      "flex items-center justify-between p-3 border rounded-lg cursor-pointer transition-all",
                      selectedItems.has(item.id)
                        ? "border-primary bg-primary/5"
                        : "border-muted hover:border-primary/50"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "w-5 h-5 rounded border-2 flex items-center justify-center transition-all",
                        selectedItems.has(item.id)
                          ? "border-primary bg-primary"
                          : "border-muted-foreground/30"
                      )}>
                        {selectedItems.has(item.id) && (
                          <CheckCircle2 className="w-3 h-3 text-primary-foreground" />
                        )}
                      </div>
                      <span className="font-medium">{item.name}</span>
                    </div>
                    <Badge variant="secondary">Qty: {item.quantity}</Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Reason Selection */}
          <div className="space-y-3">
            <Label className="text-base font-medium">Reason for {returnType}</Label>
            <Select value={reasonCategory} onValueChange={setReasonCategory}>
              <SelectTrigger>
                <SelectValue placeholder="Select a reason" />
              </SelectTrigger>
              <SelectContent>
                {RETURN_REASONS.map((r) => (
                  <SelectItem key={r.value} value={r.value}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Additional Details */}
          <div className="space-y-3">
            <Label className="text-base font-medium">Additional Details (Optional)</Label>
            <Textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Please provide more details about the issue..."
              rows={3}
            />
          </div>

          {/* Photo Upload Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-base font-medium">
                Upload Photos <span className="text-red-500">*</span>
              </Label>
              <span className="text-sm text-muted-foreground">
                {photos.length}/5 photos
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              Please upload clear photos of the items you want to {returnType}. This helps us process your request faster.
            </p>

            {/* Upload Zone */}
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={cn(
                "border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-all",
                isDragging 
                  ? "border-primary bg-primary/5" 
                  : "border-muted-foreground/30 hover:border-primary/50"
              )}
            >
              <input 
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleFileSelect}
                className="hidden"
              />
              <Camera className="w-10 h-10 mx-auto text-muted-foreground mb-2" />
              <p className="text-sm font-medium">
                {isDragging ? 'Drop photos here...' : 'Drag & drop photos or click to browse'}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                JPEG, PNG, WEBP up to 10MB each
              </p>
            </div>

            {/* Photo Previews */}
            {photoUrls.length > 0 && (
              <div className="grid grid-cols-5 gap-2 mt-3">
                {photoUrls.map((url, index) => (
                  <div key={index} className="relative group aspect-square">
                    <img
                      src={url}
                      alt={`Upload ${index + 1}`}
                      className="w-full h-full object-cover rounded-lg border"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removePhoto(index);
                      }}
                      className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="flex gap-2">
          <Button 
            variant="outline" 
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={isSubmitting || photos.length === 0 || !reasonCategory}
            className="min-w-[140px]"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                {isUploading ? 'Uploading...' : 'Submitting...'}
              </>
            ) : (
              <>
                <Upload className="w-4 h-4 mr-2" />
                Submit Request
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ReturnRequestDialog;
