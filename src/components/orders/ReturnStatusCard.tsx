
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Package, 
  RefreshCw, 
  Clock, 
  CheckCircle2, 
  XCircle,
  Truck,
  CreditCard,
  AlertCircle,
  Image,
  ExternalLink
} from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface ReturnRequest {
  id: string;
  return_number: string;
  order_id: string;
  return_type: 'return' | 'replace';
  status: 'pending' | 'approved' | 'rejected' | 'picked_up' | 'refunded' | 'replaced';
  reason: string;
  reason_category: string;
  photo_urls: string[];
  items: any[];
  refund_amount: number;
  refund_status: string;
  created_at: string;
  processed_at: string | null;
  rejection_reason: string | null;
}

interface ReturnStatusCardProps {
  returnRequest: ReturnRequest;
}

const RETURN_STATUS_STEPS = [
  { key: 'pending', label: 'Request Submitted', icon: Clock },
  { key: 'approved', label: 'Approved', icon: CheckCircle2 },
  { key: 'picked_up', label: 'Items Picked Up', icon: Truck },
  { key: 'refunded', label: 'Refund Processed', icon: CreditCard },
];

const REPLACE_STATUS_STEPS = [
  { key: 'pending', label: 'Request Submitted', icon: Clock },
  { key: 'approved', label: 'Approved', icon: CheckCircle2 },
  { key: 'picked_up', label: 'Items Picked Up', icon: Truck },
  { key: 'replaced', label: 'Replacement Sent', icon: Package },
];

const getStatusColor = (status: string) => {
  switch (status) {
    case 'pending':
      return 'bg-amber-500';
    case 'approved':
      return 'bg-blue-500';
    case 'rejected':
      return 'bg-red-500';
    case 'picked_up':
      return 'bg-purple-500';
    case 'refunded':
    case 'replaced':
      return 'bg-green-500';
    default:
      return 'bg-gray-500';
  }
};

const getStatusIndex = (status: string, isReplace: boolean): number => {
  if (status === 'rejected') return -1;
  const steps = isReplace ? REPLACE_STATUS_STEPS : RETURN_STATUS_STEPS;
  return steps.findIndex(s => s.key === status);
};

const formatDateTime = (dateString: string) => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-IN', { 
    day: 'numeric', 
    month: 'short', 
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

export const ReturnStatusCard: React.FC<ReturnStatusCardProps> = ({ returnRequest }) => {
  const isReplace = returnRequest.return_type === 'replace';
  const steps = isReplace ? REPLACE_STATUS_STEPS : RETURN_STATUS_STEPS;
  const currentStatusIndex = getStatusIndex(returnRequest.status, isReplace);
  const isRejected = returnRequest.status === 'rejected';

  return (
    <Card className={cn(
      "w-full overflow-hidden",
      isRejected && "border-red-200 dark:border-red-800"
    )}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {isReplace ? (
              <RefreshCw className="w-5 h-5 text-blue-500" />
            ) : (
              <Package className="w-5 h-5 text-amber-500" />
            )}
            <CardTitle className="text-base font-semibold">
              {isReplace ? 'Replacement Request' : 'Return Request'}
            </CardTitle>
          </div>
          <Badge className={getStatusColor(returnRequest.status)}>
            {returnRequest.status.charAt(0).toUpperCase() + returnRequest.status.slice(1).replace('_', ' ')}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground font-mono">
          {returnRequest.return_number}
        </p>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Rejection Alert */}
        {isRejected && (
          <div className="flex items-start gap-3 bg-red-50 dark:bg-red-950/20 rounded-lg p-3 border border-red-200 dark:border-red-800">
            <XCircle className="w-5 h-5 text-red-500 mt-0.5" />
            <div>
              <p className="font-medium text-red-600">Request Rejected</p>
              <p className="text-sm text-muted-foreground">
                {returnRequest.rejection_reason || 'Your return/replacement request could not be approved.'}
              </p>
            </div>
          </div>
        )}

        {/* Status Timeline */}
        {!isRejected && (
          <div className="relative flex justify-between items-center py-4">
            {/* Background Line */}
            <div className="absolute left-0 right-0 top-1/2 h-1 bg-muted -translate-y-1/2" />
            
            {/* Progress Line */}
            <motion.div 
              className="absolute left-0 top-1/2 h-1 bg-primary -translate-y-1/2"
              initial={{ width: '0%' }}
              animate={{ 
                width: `${Math.max(0, currentStatusIndex) / (steps.length - 1) * 100}%` 
              }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
            />

            {/* Steps */}
            {steps.map((step, index) => {
              const StepIcon = step.icon;
              const isCompleted = index <= currentStatusIndex;
              const isCurrent = index === currentStatusIndex;

              return (
                <div key={step.key} className="relative flex flex-col items-center z-10">
                  <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: index * 0.1 }}
                    className={cn(
                      "w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all",
                      isCompleted 
                        ? "bg-primary border-primary text-primary-foreground" 
                        : "bg-background border-muted-foreground/30 text-muted-foreground"
                    )}
                  >
                    <StepIcon className="w-5 h-5" />
                  </motion.div>
                  <span className={cn(
                    "text-xs mt-2 text-center max-w-[70px]",
                    isCompleted ? "text-foreground font-medium" : "text-muted-foreground"
                  )}>
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Details Grid */}
        <div className="grid grid-cols-2 gap-4 pt-2 border-t">
          <div>
            <p className="text-xs text-muted-foreground">Reason</p>
            <p className="text-sm font-medium capitalize">
              {returnRequest.reason_category?.replace('_', ' ') || 'Not specified'}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Submitted On</p>
            <p className="text-sm font-medium">
              {formatDateTime(returnRequest.created_at)}
            </p>
          </div>
          
          {!isReplace && returnRequest.refund_amount > 0 && (
            <>
              <div>
                <p className="text-xs text-muted-foreground">Refund Amount</p>
                <p className="text-sm font-medium text-green-600">
                  ₹{returnRequest.refund_amount?.toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Refund Status</p>
                <Badge variant="outline" className={cn(
                  "text-xs",
                  returnRequest.refund_status === 'processed' && "bg-green-50 text-green-600 border-green-200",
                  returnRequest.refund_status === 'pending' && "bg-amber-50 text-amber-600 border-amber-200"
                )}>
                  {returnRequest.refund_status || 'Pending'}
                </Badge>
              </div>
            </>
          )}

          {returnRequest.processed_at && (
            <div className="col-span-2">
              <p className="text-xs text-muted-foreground">Processed On</p>
              <p className="text-sm font-medium">
                {formatDateTime(returnRequest.processed_at)}
              </p>
            </div>
          )}
        </div>

        {/* Uploaded Photos */}
        {returnRequest.photo_urls && returnRequest.photo_urls.length > 0 && (
          <div className="pt-2 border-t">
            <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1">
              <Image className="w-3 h-3" />
              Uploaded Photos
            </p>
            <div className="flex gap-2 overflow-x-auto pb-2">
              {returnRequest.photo_urls.map((url, index) => (
                <a 
                  key={index} 
                  href={url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="relative group flex-shrink-0"
                >
                  <img
                    src={url}
                    alt={`Return photo ${index + 1}`}
                    className="w-16 h-16 object-cover rounded-lg border"
                  />
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
                    <ExternalLink className="w-4 h-4 text-white" />
                  </div>
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Additional Notes */}
        {returnRequest.reason && (
          <div className="pt-2 border-t">
            <p className="text-xs text-muted-foreground mb-1">Additional Notes</p>
            <p className="text-sm text-muted-foreground">{returnRequest.reason}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

// Component to show multiple return requests
interface ReturnRequestsListProps {
  returnRequests: ReturnRequest[];
}

export const ReturnRequestsList: React.FC<ReturnRequestsListProps> = ({ returnRequests }) => {
  if (!returnRequests || returnRequests.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold flex items-center gap-2">
        <Package className="w-5 h-5" />
        Return/Replacement Requests
      </h3>
      <div className="space-y-3">
        {returnRequests.map((request) => (
          <ReturnStatusCard key={request.id} returnRequest={request} />
        ))}
      </div>
    </div>
  );
};

export default ReturnStatusCard;
