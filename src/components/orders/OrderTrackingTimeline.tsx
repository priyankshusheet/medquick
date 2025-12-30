
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Package, 
  CheckCircle2, 
  Truck, 
  Clock, 
  MapPin, 
  PhoneCall,
  AlertCircle,
  PackageCheck,
  XCircle
} from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface OrderTracking {
  id: string;
  status: string;
  title: string;
  description: string | null;
  location: string | null;
  timestamp: string;
}

interface OrderTrackingTimelineProps {
  orderStatus: string;
  orderNumber?: string;
  createdAt: string;
  deliveredAt?: string | null;
  estimatedDelivery?: string | null;
  assignedDeliveryPartner?: string | null;
  deliveryPartnerPhone?: string | null;
  trackingHistory?: OrderTracking[];
}

const STATUS_STEPS = [
  { 
    key: 'pending', 
    label: 'Order Placed', 
    icon: Package,
    description: 'Your order has been received'
  },
  { 
    key: 'approved', 
    label: 'Order Confirmed', 
    icon: CheckCircle2,
    description: 'Order verified and approved'
  },
  { 
    key: 'processing', 
    label: 'Processing', 
    icon: PackageCheck,
    description: 'Preparing your medicines'
  },
  { 
    key: 'out_for_delivery', 
    label: 'Out for Delivery', 
    icon: Truck,
    description: 'On the way to you'
  },
  { 
    key: 'delivered', 
    label: 'Delivered', 
    icon: CheckCircle2,
    description: 'Successfully delivered'
  }
];

const getStatusIndex = (status: string): number => {
  if (status === 'cancelled') return -1;
  const index = STATUS_STEPS.findIndex(s => s.key === status);
  return index >= 0 ? index : 0;
};

const formatDateTime = (dateString: string) => {
  const date = new Date(dateString);
  return {
    date: date.toLocaleDateString('en-IN', { 
      day: 'numeric', 
      month: 'short', 
      year: 'numeric' 
    }),
    time: date.toLocaleTimeString('en-IN', { 
      hour: '2-digit', 
      minute: '2-digit' 
    })
  };
};

export const OrderTrackingTimeline: React.FC<OrderTrackingTimelineProps> = ({
  orderStatus,
  orderNumber,
  createdAt,
  deliveredAt,
  estimatedDelivery,
  assignedDeliveryPartner,
  deliveryPartnerPhone,
  trackingHistory = []
}) => {
  const currentStatusIndex = getStatusIndex(orderStatus);
  const isCancelled = orderStatus === 'cancelled';

  // Generate timeline from history or default steps
  const getTimelineSteps = () => {
    if (trackingHistory && trackingHistory.length > 0) {
      return trackingHistory.map(t => ({
        status: t.status,
        title: t.title,
        description: t.description,
        location: t.location,
        timestamp: t.timestamp,
        completed: true
      }));
    }

    // Default timeline based on current status
    return STATUS_STEPS.map((step, index) => {
      let timestamp = null;
      if (index === 0) {
        timestamp = createdAt;
      } else if (step.key === 'delivered' && deliveredAt) {
        timestamp = deliveredAt;
      }

      return {
        ...step,
        timestamp,
        completed: !isCancelled && index <= currentStatusIndex,
        current: index === currentStatusIndex
      };
    });
  };

  const timelineSteps = getTimelineSteps();

  return (
    <Card className="w-full">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <Clock className="w-5 h-5 text-primary" />
            Order Tracking
          </CardTitle>
          {orderNumber && (
            <Badge variant="outline" className="font-mono">
              {orderNumber}
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Status Badge */}
        <div className="flex items-center justify-between bg-muted/50 rounded-lg p-3">
          <div>
            <p className="text-sm text-muted-foreground">Current Status</p>
            <Badge 
              className={cn(
                "mt-1 text-sm",
                isCancelled ? "bg-red-500" :
                orderStatus === 'delivered' ? "bg-green-500" :
                orderStatus === 'out_for_delivery' ? "bg-blue-500" :
                "bg-amber-500"
              )}
            >
              {isCancelled ? 'Cancelled' : STATUS_STEPS[currentStatusIndex]?.label || orderStatus}
            </Badge>
          </div>
          {estimatedDelivery && orderStatus !== 'delivered' && !isCancelled && (
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Expected Delivery</p>
              <p className="font-medium text-primary">
                {formatDateTime(estimatedDelivery).date}
              </p>
            </div>
          )}
          {deliveredAt && orderStatus === 'delivered' && (
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Delivered On</p>
              <p className="font-medium text-green-600">
                {formatDateTime(deliveredAt).date}
              </p>
            </div>
          )}
        </div>

        {/* Delivery Partner Info */}
        {assignedDeliveryPartner && orderStatus === 'out_for_delivery' && (
          <div className="flex items-center justify-between bg-blue-50 dark:bg-blue-950/20 rounded-lg p-3 border border-blue-200 dark:border-blue-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center">
                <Truck className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="font-medium">{assignedDeliveryPartner}</p>
                <p className="text-sm text-muted-foreground">Delivery Partner</p>
              </div>
            </div>
            {deliveryPartnerPhone && (
              <a 
                href={`tel:${deliveryPartnerPhone}`}
                className="flex items-center gap-2 px-3 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
              >
                <PhoneCall className="w-4 h-4" />
                <span className="text-sm">Call</span>
              </a>
            )}
          </div>
        )}

        {/* Cancelled Alert */}
        {isCancelled && (
          <div className="flex items-center gap-3 bg-red-50 dark:bg-red-950/20 rounded-lg p-3 border border-red-200 dark:border-red-800">
            <XCircle className="w-6 h-6 text-red-500" />
            <div>
              <p className="font-medium text-red-600">Order Cancelled</p>
              <p className="text-sm text-muted-foreground">
                This order has been cancelled. Refund will be processed within 5-7 business days.
              </p>
            </div>
          </div>
        )}

        {/* Timeline */}
        {!isCancelled && (
          <div className="relative pt-4">
            {timelineSteps.map((step, index) => {
              const StepIcon = STATUS_STEPS.find(s => s.key === step.status)?.icon || Package;
              const isCompleted = step.completed;
              const isCurrent = index === currentStatusIndex;
              const isLast = index === timelineSteps.length - 1;

              return (
                <motion.div
                  key={step.status || index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="relative flex gap-4 pb-6"
                >
                  {/* Connector Line */}
                  {!isLast && (
                    <div 
                      className={cn(
                        "absolute left-[18px] top-9 w-0.5 h-[calc(100%-24px)]",
                        isCompleted ? "bg-primary" : "bg-muted"
                      )}
                    />
                  )}

                  {/* Icon Circle */}
                  <div 
                    className={cn(
                      "relative z-10 flex items-center justify-center w-9 h-9 rounded-full border-2 transition-all duration-300",
                      isCompleted 
                        ? "bg-primary border-primary text-primary-foreground" 
                        : isCurrent
                          ? "bg-primary/20 border-primary text-primary animate-pulse"
                          : "bg-muted border-muted-foreground/30 text-muted-foreground"
                    )}
                  >
                    <StepIcon className="w-4 h-4" />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 
                        className={cn(
                          "font-medium",
                          isCompleted ? "text-foreground" : "text-muted-foreground"
                        )}
                      >
                        {step.title || STATUS_STEPS.find(s => s.key === step.status)?.label || step.status}
                      </h4>
                      {isCurrent && (
                        <Badge variant="secondary" className="text-xs animate-pulse">
                          Current
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground mt-0.5">
                      {step.description || STATUS_STEPS.find(s => s.key === step.status)?.description}
                    </p>
                    
                    {/* Timestamp and Location */}
                    <div className="flex flex-wrap items-center gap-3 mt-1">
                      {step.timestamp && (
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatDateTime(step.timestamp).date} at {formatDateTime(step.timestamp).time}
                        </span>
                      )}
                      {step.location && (
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {step.location}
                        </span>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default OrderTrackingTimeline;
