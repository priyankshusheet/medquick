
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Order, useOrders } from '@/contexts/OrderContext';
import { format } from 'date-fns';
import { Check, Clock, Package, Phone, MapPin, FileText, X, CreditCard, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/components/ui/sonner';

type OrderDetailProps = {
  order: Order;
  showAdminControls?: boolean;
};

const OrderDetail: React.FC<OrderDetailProps> = ({ order, showAdminControls = false }) => {
  const { updateOrderStatus } = useOrders();
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  
  const getStatusIcon = () => {
    switch (order.status) {
      case 'pending':
        return <Clock className="h-5 w-5 text-amber-500" />;
      case 'approved':
        return <Check className="h-5 w-5 text-medical-green" />;
      case 'delivered':
        return <Package className="h-5 w-5 text-medical-blue" />;
      case 'rejected':
        return <X className="h-5 w-5 text-red-500" />;
      default:
        return <Clock className="h-5 w-5" />;
    }
  };

  const getStatusText = () => {
    switch (order.status) {
      case 'pending':
        return 'Waiting for pharmacy approval';
      case 'approved':
        return 'Order approved, preparing for delivery';
      case 'delivered':
        return 'Order has been delivered';
      case 'rejected':
        return 'Order rejected by pharmacy';
      default:
        return 'Unknown status';
    }
  };

  const handleApprove = () => {
    updateOrderStatus(order.id, 'approved');
  };

  const handleReject = () => {
    updateOrderStatus(order.id, 'rejected');
  };

  const handleMarkDelivered = () => {
    updateOrderStatus(order.id, 'delivered');
  };

  const handlePayment = async () => {
    setIsProcessingPayment(true);
    try {
      const { data, error } = await supabase.functions.invoke('create-payment', {
        body: { orderId: order.id }
      });

      if (error) {
        throw new Error(error.message);
      }

      if (data?.url) {
        window.open(data.url, '_blank');
      } else {
        throw new Error('No payment URL received');
      }
    } catch (error: any) {
      console.error('Payment error:', error);
      toast.error(error.message || 'Failed to initiate payment');
    } finally {
      setIsProcessingPayment(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="w-full">
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="text-xl">Order #{order.id.slice(-6)}</CardTitle>
            <StatusBadge status={order.status} />
          </div>
          <CardDescription>
            {format(new Date(order.createdAt), 'PPP p')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {/* Status Timeline */}
            <div className="flex items-center gap-2">
              {getStatusIcon()}
              <p>{getStatusText()}</p>
            </div>
            
            {/* Pay Now Button for approved orders (customer view) */}
            {!showAdminControls && order.status === 'approved' && (
              <div className="bg-primary/10 border border-primary/30 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-text-primary">Payment Required</p>
                    <p className="text-sm text-text-secondary">Complete payment to proceed</p>
                  </div>
                  <Button 
                    className="bg-primary hover:bg-primary/90"
                    onClick={handlePayment}
                    disabled={isProcessingPayment}
                  >
                    {isProcessingPayment ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <CreditCard className="mr-2 h-4 w-4" />
                        Pay Now - ₹5
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}

            {/* Admin Controls */}
            {showAdminControls && order.status === 'pending' && (
              <div className="flex gap-3">
                <Button 
                  className="flex-1 bg-medical-green hover:bg-medical-green/90" 
                  onClick={handleApprove}
                >
                  <Check className="mr-2" /> Approve Order
                </Button>
                <Button 
                  variant="outline" 
                  className="flex-1 border-red-500 text-red-500 hover:bg-red-50"
                  onClick={handleReject}
                >
                  <X className="mr-2" /> Reject Order
                </Button>
              </div>
            )}
            
            {/* Admin Controls for Approved Orders */}
            {showAdminControls && order.status === 'approved' && (
              <div>
                <Button 
                  className="w-full bg-medical-blue hover:bg-medical-blue/90"
                  onClick={handleMarkDelivered}
                >
                  <Package className="mr-2" /> Mark as Delivered
                </Button>
              </div>
            )}
            
            {/* Prescription Info */}
            <div className="border-t pt-4">
              <h3 className="font-medium flex items-center gap-2">
                <FileText className="h-4 w-4" /> Prescription
              </h3>
              <div className="mt-2">
                {order.prescriptionUrl.startsWith('data:image') ? (
                  <img 
                    src={order.prescriptionUrl} 
                    alt="Prescription" 
                    className="w-full h-auto max-h-48 object-contain rounded border"
                  />
                ) : (
                  <div className="p-4 bg-gray-100 rounded text-center">
                    <FileText className="h-8 w-8 mx-auto mb-2" />
                    <p className="text-sm">Prescription document uploaded</p>
                  </div>
                )}
              </div>
            </div>
            
            {/* Contact Info */}
            <div className="border-t pt-4">
              <h3 className="font-medium flex items-center gap-2">
                <Phone className="h-4 w-4" /> Contact Information
              </h3>
              <p className="mt-2">Primary: {order.phone}</p>
              {order.alternatePhone && <p>Alternate: {order.alternatePhone}</p>}
            </div>
            
            {/* Delivery Address */}
            <div className="border-t pt-4">
              <h3 className="font-medium flex items-center gap-2">
                <MapPin className="h-4 w-4" /> Delivery Address
              </h3>
              <div className="mt-2">
                <p>{order.address.street}</p>
                <p>{order.address.city}, {order.address.state} {order.address.zipCode}</p>
                {order.address.landmark && <p>Landmark: {order.address.landmark}</p>}
              </div>
            </div>
            
            {/* Notes if any */}
            {order.notes && (
              <div className="border-t pt-4">
                <h3 className="font-medium">Additional Notes</h3>
                <p className="mt-2 text-muted-foreground">{order.notes}</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

// Helper component for status badges
const StatusBadge: React.FC<{ status: Order['status'] }> = ({ status }) => {
  switch (status) {
    case 'pending':
      return <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100">Pending</Badge>;
    case 'approved':
      return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Approved</Badge>;
    case 'rejected':
      return <Badge className="bg-red-100 text-red-800 hover:bg-red-100">Rejected</Badge>;
    case 'delivered':
      return <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100">Delivered</Badge>;
    default:
      return null;
  }
};

export default OrderDetail;
