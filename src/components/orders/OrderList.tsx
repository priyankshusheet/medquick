
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Order, OrderStatus } from '@/contexts/OrderContext';
import { formatDistanceToNow } from 'date-fns';
import { Package, Truck, CheckCircle2, Clock, XCircle, PackageCheck, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

type OrderListProps = {
  orders: Order[];
};

const OrderList: React.FC<OrderListProps> = ({ orders }) => {
  const navigate = useNavigate();

  if (orders.length === 0) {
    return (
      <Card className="w-full">
        <CardContent className="pt-6">
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <Package className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium">No orders yet</h3>
            <p className="text-muted-foreground mt-2">
              Your orders will appear here once you place them
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Calculate return window info
  const getReturnWindowInfo = (order: Order) => {
    if (order.status !== 'delivered' || !order.delivered_at) return null;
    const deliveryDate = new Date(order.delivered_at);
    const deadline = new Date(deliveryDate.getTime() + 48 * 60 * 60 * 1000);
    const now = new Date();
    const hoursRemaining = (deadline.getTime() - now.getTime()) / (1000 * 60 * 60);
    
    if (hoursRemaining <= 0) return { expired: true, hours: 0 };
    return { expired: false, hours: Math.floor(hoursRemaining) };
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="text-xl flex items-center gap-2">
          <Package className="w-5 h-5" />
          My Orders
        </CardTitle>
        <CardDescription>
          Track and manage your medication orders
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {orders.map((order, index) => {
            const returnWindowInfo = getReturnWindowInfo(order);
            
            return (
              <motion.div
                key={order.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card 
                  className={cn(
                    "hover:bg-accent/50 cursor-pointer transition-all hover:shadow-md",
                    order.status === 'delivered' && "border-green-200 dark:border-green-800"
                  )}
                  onClick={() => navigate(`/order/${order.id}`)}
                >
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold">
                            {order.order_number || `Order #${order.id.slice(-6)}`}
                          </p>
                          <StatusBadge status={order.status} />
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {formatDistanceToNow(new Date(order.createdAt || order.created_at || new Date()), { addSuffix: true })}
                        </p>
                        
                        {/* Return Window Badge */}
                        {returnWindowInfo && !returnWindowInfo.expired && (
                          <Badge variant="outline" className="text-amber-600 border-amber-300 bg-amber-50 dark:bg-amber-950/20 text-xs">
                            <RefreshCw className="w-3 h-3 mr-1" />
                            {returnWindowInfo.hours}h left for return
                          </Badge>
                        )}
                        
                        {/* Show return requests if any */}
                        {order.return_requests && order.return_requests.length > 0 && (
                          <Badge variant="outline" className="text-purple-600 border-purple-300 text-xs">
                            <Package className="w-3 h-3 mr-1" />
                            Return in progress
                          </Badge>
                        )}
                      </div>
                      <div className="text-right space-y-1">
                        <p className="text-sm font-medium">{order.address?.street || order.address_line1}</p>
                        <p className="text-xs text-muted-foreground">
                          {order.address?.city || order.city}, {order.address?.state || order.state}
                        </p>
                        {order.total_amount && (
                          <p className="text-sm font-semibold text-primary">
                            ₹{order.total_amount.toFixed(2)}
                          </p>
                        )}
                      </div>
                    </div>
                    
                    {/* Status Progress Bar for active orders */}
                    {order.status !== 'delivered' && order.status !== 'cancelled' && (
                      <div className="mt-4 pt-3 border-t">
                        <OrderProgressBar status={order.status} />
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};

// Progress bar component
const OrderProgressBar: React.FC<{ status: OrderStatus }> = ({ status }) => {
  const steps = [
    { key: 'pending', label: 'Placed', icon: Clock },
    { key: 'approved', label: 'Confirmed', icon: CheckCircle2 },
    { key: 'processing', label: 'Processing', icon: PackageCheck },
    { key: 'out_for_delivery', label: 'Delivering', icon: Truck },
    { key: 'delivered', label: 'Delivered', icon: CheckCircle2 }
  ];
  
  const currentIndex = steps.findIndex(s => s.key === status);
  
  return (
    <div className="flex items-center justify-between relative">
      {/* Background line */}
      <div className="absolute left-0 right-0 h-1 bg-muted top-3" />
      
      {/* Progress line */}
      <motion.div 
        className="absolute left-0 h-1 bg-primary top-3"
        initial={{ width: '0%' }}
        animate={{ width: `${(currentIndex / (steps.length - 1)) * 100}%` }}
        transition={{ duration: 0.5 }}
      />
      
      {steps.map((step, index) => {
        const StepIcon = step.icon;
        const isCompleted = index <= currentIndex;
        const isCurrent = index === currentIndex;
        
        return (
          <div key={step.key} className="flex flex-col items-center relative z-10">
            <div className={cn(
              "w-6 h-6 rounded-full flex items-center justify-center",
              isCompleted ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
            )}>
              <StepIcon className="w-3 h-3" />
            </div>
            <span className={cn(
              "text-[10px] mt-1",
              isCurrent ? "font-medium text-primary" : "text-muted-foreground"
            )}>
              {step.label}
            </span>
          </div>
        );
      })}
    </div>
  );
};

// Helper component for status badges
const StatusBadge: React.FC<{ status: OrderStatus }> = ({ status }) => {
  const statusConfig: Record<OrderStatus, { label: string; className: string; icon: React.ReactNode }> = {
    pending: { 
      label: 'Pending', 
      className: 'bg-amber-100 text-amber-700 border-amber-300',
      icon: <Clock className="w-3 h-3" />
    },
    approved: { 
      label: 'Confirmed', 
      className: 'bg-blue-100 text-blue-700 border-blue-300',
      icon: <CheckCircle2 className="w-3 h-3" />
    },
    processing: { 
      label: 'Processing', 
      className: 'bg-purple-100 text-purple-700 border-purple-300',
      icon: <PackageCheck className="w-3 h-3" />
    },
    out_for_delivery: { 
      label: 'Out for Delivery', 
      className: 'bg-indigo-100 text-indigo-700 border-indigo-300',
      icon: <Truck className="w-3 h-3" />
    },
    delivered: { 
      label: 'Delivered', 
      className: 'bg-green-100 text-green-700 border-green-300',
      icon: <CheckCircle2 className="w-3 h-3" />
    },
    cancelled: { 
      label: 'Cancelled', 
      className: 'bg-red-100 text-red-700 border-red-300',
      icon: <XCircle className="w-3 h-3" />
    },
    rejected: { 
      label: 'Rejected', 
      className: 'bg-red-100 text-red-700 border-red-300',
      icon: <XCircle className="w-3 h-3" />
    }
  };

  const config = statusConfig[status] || statusConfig.pending;
  
  return (
    <Badge variant="outline" className={cn("flex items-center gap-1", config.className)}>
      {config.icon}
      {config.label}
    </Badge>
  );
};

export default OrderList;
