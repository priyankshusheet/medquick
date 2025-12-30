import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useOrders, Order } from '@/contexts/OrderContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { format, formatDistanceToNow } from 'date-fns';
import { 
  ArrowLeft, 
  Package, 
  FileText, 
  Phone, 
  MapPin, 
  Check, 
  X, 
  Clock,
  Truck,
  RefreshCw
} from 'lucide-react';
import { motion } from 'framer-motion';

const AdminOrderDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const { getOrderById, updateOrderStatus, isLoading } = useOrders();
  const navigate = useNavigate();

  const order = id ? getOrderById(id) : undefined;

  const handleApprove = () => {
    if (order) updateOrderStatus(order.id, 'approved');
  };

  const handleReject = () => {
    if (order) updateOrderStatus(order.id, 'cancelled');
  };

  const handleMarkDelivered = () => {
    if (order) updateOrderStatus(order.id, 'delivered');
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold mb-4">Order Not Found</h2>
          <p className="mb-6 text-muted-foreground">The order you're looking for doesn't exist or has been removed.</p>
          <Button onClick={() => navigate('/admin/orders')}>
            Back to Orders
          </Button>
        </div>
      </div>
    );
  }

  const getStatusBadge = (status: Order['status']) => {
    switch (status) {
      case 'pending':
        return <Badge className="bg-amber-500">Pending Review</Badge>;
      case 'approved':
        return <Badge className="bg-green-500">Approved</Badge>;
      case 'cancelled':
        return <Badge className="bg-red-500">Rejected/Cancelled</Badge>;
      case 'delivered':
        return <Badge className="bg-blue-500">Delivered</Badge>;
      case 'processing':
        return <Badge className="bg-purple-500">Processing</Badge>;
      case 'out_for_delivery':
        return <Badge className="bg-indigo-500">Out for Delivery</Badge>;
      default:
        return null;
    }
  };

  return (
    <motion.div 
      className="max-w-4xl mx-auto space-y-6 p-4"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <Button 
            variant="ghost" 
            size="sm"
            className="mb-2 -ml-2"
            onClick={() => navigate('/admin/orders')}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Orders
          </Button>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Package className="w-6 h-6" />
            Order Management
          </h1>
          <p className="text-muted-foreground font-mono mt-1">
            Order #{order.id.slice(-6)}
            {order.order_number && ` • ${order.order_number}`}
          </p>
        </div>
        {getStatusBadge(order.status)}
      </div>

      {/* Admin Action Buttons */}
      {order.status === 'pending' && (
        <Card className="border-amber-200 bg-amber-50/50 dark:bg-amber-950/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2 text-amber-700 dark:text-amber-400">
              <Clock className="w-5 h-5" />
              Action Required
            </CardTitle>
            <CardDescription>Review and process this order</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3">
              <Button 
                className="flex-1 bg-green-600 hover:bg-green-700"
                onClick={handleApprove}
              >
                <Check className="w-4 h-4 mr-2" />
                Approve Order
              </Button>
              <Button 
                variant="destructive"
                className="flex-1"
                onClick={handleReject}
              >
                <X className="w-4 h-4 mr-2" />
                Reject Order
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {order.status === 'approved' && (
        <Card className="border-green-200 bg-green-50/50 dark:bg-green-950/20">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-green-700 dark:text-green-400">Order Approved</p>
                <p className="text-sm text-muted-foreground">Ready for delivery</p>
              </div>
              <Button 
                className="bg-blue-600 hover:bg-blue-700"
                onClick={handleMarkDelivered}
              >
                <Truck className="w-4 h-4 mr-2" />
                Mark as Delivered
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {/* Prescription */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Prescription
            </CardTitle>
          </CardHeader>
          <CardContent>
            {order.prescriptionUrl?.startsWith('data:image') ? (
              <img 
                src={order.prescriptionUrl} 
                alt="Prescription" 
                className="w-full h-auto max-h-64 object-contain rounded-lg border"
              />
            ) : order.prescriptionUrl ? (
              <div className="p-6 bg-muted rounded-lg text-center">
                <FileText className="w-10 h-10 mx-auto mb-2 text-muted-foreground" />
                <p className="text-sm">Prescription document uploaded</p>
                <a 
                  href={order.prescriptionUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-primary text-sm underline mt-2 inline-block"
                >
                  View Prescription
                </a>
              </div>
            ) : (
              <div className="p-6 bg-muted rounded-lg text-center text-muted-foreground">
                No prescription uploaded
              </div>
            )}
          </CardContent>
        </Card>

        {/* Customer & Delivery Info */}
        <div className="space-y-6">
          {/* Contact Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Phone className="w-5 h-5" />
                Contact Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Primary Phone</span>
                <span className="font-medium">{order.phone || 'Not provided'}</span>
              </div>
              {order.alternatePhone && (
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Alternate Phone</span>
                  <span className="font-medium">{order.alternatePhone}</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Delivery Address */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <MapPin className="w-5 h-5" />
                Delivery Address
              </CardTitle>
            </CardHeader>
            <CardContent>
              {order.address ? (
                <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 rounded-lg border border-blue-200 dark:border-blue-800">
                  <div className="space-y-1">
                    <p className="font-semibold">{order.address.street}</p>
                    <p className="text-muted-foreground">
                      {order.address.city}, {order.address.state} - <span className="font-medium">{order.address.zipCode}</span>
                    </p>
                    {order.address.landmark && (
                      <p className="text-sm text-muted-foreground">
                        <span className="font-medium">Landmark:</span> {order.address.landmark}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground">No address provided</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Order Timeline */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Order Timeline</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative pl-8 space-y-4">
            <div className="absolute left-3 top-2 bottom-2 w-0.5 bg-muted" />
            
            <div className="relative flex gap-3">
              <div className="absolute -left-5 w-4 h-4 rounded-full bg-blue-500 border-2 border-white dark:border-gray-900" />
              <div>
                <p className="font-medium text-sm">Order Created</p>
                <p className="text-xs text-muted-foreground">
                  {format(new Date(order.createdAt || order.created_at || new Date()), 'PPP p')}
                </p>
              </div>
            </div>
            
            {order.status !== 'pending' && (
              <div className="relative flex gap-3">
                <div className={`absolute -left-5 w-4 h-4 rounded-full border-2 border-white dark:border-gray-900 ${
                  order.status === 'cancelled' ? 'bg-red-500' : 'bg-green-500'
                }`} />
                <div>
                  <p className="font-medium text-sm">
                    {order.status === 'cancelled' ? 'Order Cancelled/Rejected' : 'Order Approved'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(order.createdAt || order.created_at || new Date()), { addSuffix: true })}
                  </p>
                </div>
              </div>
            )}
            
            {order.status === 'delivered' && (
              <div className="relative flex gap-3">
                <div className="absolute -left-5 w-4 h-4 rounded-full bg-blue-500 border-2 border-white dark:border-gray-900" />
                <div>
                  <p className="font-medium text-sm">Order Delivered</p>
                  <p className="text-xs text-muted-foreground">
                    {order.delivered_at 
                      ? format(new Date(order.delivered_at), 'PPP p')
                      : 'Delivery completed'
                    }
                  </p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Return Requests (Admin View) */}
      {order.return_requests && order.return_requests.length > 0 && (
        <Card className="border-amber-200">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2 text-amber-700">
              <RefreshCw className="w-5 h-5" />
              Return Requests ({order.return_requests.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {order.return_requests.map((req: any, index: number) => (
                <div key={req.id || index} className="p-3 bg-muted rounded-lg">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium text-sm">{req.return_number || `Request ${index + 1}`}</p>
                      <p className="text-xs text-muted-foreground capitalize">{req.reason_category?.replace('_', ' ')}</p>
                    </div>
                    <Badge className={
                      req.status === 'pending' ? 'bg-amber-500' :
                      req.status === 'approved' ? 'bg-green-500' :
                      req.status === 'rejected' ? 'bg-red-500' : 'bg-blue-500'
                    }>
                      {req.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
            <Button 
              variant="outline" 
              className="w-full mt-4"
              onClick={() => navigate('/admin/returns-dashboard')}
            >
              View All Returns
            </Button>
          </CardContent>
        </Card>
      )}
    </motion.div>
  );
};

export default AdminOrderDetailPage;
