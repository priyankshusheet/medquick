
import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useOrders } from '@/contexts/OrderContext';
import OrderDetail from '@/components/orders/OrderDetail';
import OrderTrackingTimeline from '@/components/orders/OrderTrackingTimeline';
import ReturnRequestDialog from '@/components/orders/ReturnRequestDialog';
import { ReturnRequestsList } from '@/components/orders/ReturnStatusCard';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ArrowLeft, Package, RefreshCw, Clock } from 'lucide-react';

const OrderDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const { getOrderById, isLoading, canRequestReturn } = useOrders();
  const navigate = useNavigate();
  const isAdminView = window.location.pathname.includes('/admin');
  const [showReturnDialog, setShowReturnDialog] = useState(false);

  const order = id ? getOrderById(id) : undefined;

  // Calculate time remaining for return window
  const getReturnWindowInfo = () => {
    if (!order?.delivered_at) return null;
    const deliveryDate = new Date(order.delivered_at);
    const deadline = new Date(deliveryDate.getTime() + 48 * 60 * 60 * 1000);
    const now = new Date();
    const hoursRemaining = (deadline.getTime() - now.getTime()) / (1000 * 60 * 60);
    
    if (hoursRemaining <= 0) return { expired: true, hours: 0, minutes: 0 };
    return { 
      expired: false, 
      hours: Math.floor(hoursRemaining),
      minutes: Math.floor((hoursRemaining % 1) * 60)
    };
  };

  const returnWindowInfo = order?.status === 'delivered' ? getReturnWindowInfo() : null;
  const canReturn = order ? canRequestReturn(order.id) : false;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-medical-blue"></div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold mb-4">Order Not Found</h2>
          <p className="mb-6">The order you're looking for doesn't exist or has been removed.</p>
          <Button onClick={() => navigate(isAdminView ? '/admin/orders' : '/orders')}>
            Back to Orders
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <Button 
            variant="ghost" 
            size="sm"
            className="mb-2 -ml-2"
            onClick={() => navigate(isAdminView ? '/admin/orders' : '/orders')}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Orders
          </Button>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Package className="w-6 h-6" />
            Order Details
          </h1>
          {order.order_number && (
            <p className="text-sm text-muted-foreground font-mono mt-1">
              {order.order_number}
            </p>
          )}
        </div>
        
        {/* Return/Replace Button - Only show for delivered orders within window */}
        {order.status === 'delivered' && !isAdminView && (
          <div className="flex flex-col items-end gap-2">
            {canReturn && (
              <Button 
                onClick={() => setShowReturnDialog(true)}
                variant="outline"
                className="border-amber-500 text-amber-600 hover:bg-amber-50"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Return / Replace
              </Button>
            )}
            {returnWindowInfo && (
              <Badge 
                variant="outline" 
                className={returnWindowInfo.expired 
                  ? "text-red-500 border-red-200" 
                  : "text-amber-600 border-amber-200"
                }
              >
                <Clock className="w-3 h-3 mr-1" />
                {returnWindowInfo.expired 
                  ? 'Return window expired' 
                  : `${returnWindowInfo.hours}h ${returnWindowInfo.minutes}m left`
                }
              </Badge>
            )}
          </div>
        )}
      </div>

      {/* Order Tracking Timeline - For User View */}
      {!isAdminView && (
        <OrderTrackingTimeline
          orderStatus={order.status}
          orderNumber={order.order_number}
          createdAt={order.createdAt || order.created_at || new Date().toISOString()}
          deliveredAt={order.delivered_at}
          estimatedDelivery={order.estimated_delivery}
          assignedDeliveryPartner={order.assigned_delivery_partner}
          deliveryPartnerPhone={order.delivery_partner_phone}
          trackingHistory={order.tracking}
        />
      )}

      <Separator />

      {/* Order Details */}
      <OrderDetail order={order} showAdminControls={isAdminView} />

      {/* Return Requests Section */}
      {order.return_requests && order.return_requests.length > 0 && (
        <>
          <Separator />
          <ReturnRequestsList returnRequests={order.return_requests as any[]} />
        </>
      )}

      {/* Return Request Dialog */}
      <ReturnRequestDialog
        open={showReturnDialog}
        onOpenChange={setShowReturnDialog}
        orderId={order.id}
        orderNumber={order.order_number}
        items={order.items?.map((item: any) => ({
          id: item.id || item.medicine_id,
          name: item.medicine_name || item.name,
          quantity: item.quantity,
          batch_id: item.batch_id
        })) || []}
        deliveredAt={order.delivered_at}
      />
    </div>
  );
};

export default OrderDetailPage;
