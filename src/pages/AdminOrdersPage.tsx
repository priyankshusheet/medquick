
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useOrders, Order } from '@/contexts/OrderContext';
import { Button } from '@/components/ui/button';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { Badge } from '@/components/ui/badge';
import { formatDistanceToNow } from 'date-fns';
import { Check, X, FileText, Phone } from 'lucide-react';

const AdminOrdersPage = () => {
  const { orders, updateOrderStatus } = useOrders();
  const navigate = useNavigate();

  const pendingOrders = orders.filter(order => order.status === 'pending');
  
  const handleApprove = (order: Order) => {
    updateOrderStatus(order.id, 'approved');
  };
  
  const handleReject = (order: Order) => {
    updateOrderStatus(order.id, 'rejected');
  };

  return (
    <div className="max-w-4xl mx-auto p-4">
      <h1 className="text-2xl font-bold mb-6">Order Management</h1>
      
      <div className="mb-6">
        <Card>
          <CardHeader>
            <CardTitle>Pending Orders</CardTitle>
            <CardDescription>Review and process customer orders</CardDescription>
          </CardHeader>
          <CardContent>
            {pendingOrders.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No pending orders to review
              </div>
            ) : (
              <div className="space-y-4">
                {pendingOrders.map((order) => (
                  <Card key={order.id} className="overflow-hidden">
                    <CardHeader className="bg-muted/40 pb-2">
                      <div className="flex justify-between">
                        <CardTitle className="text-lg">Order #{order.id.slice(-6)}</CardTitle>
                        <Badge variant="outline" className="bg-amber-100 text-amber-800">Pending</Badge>
                      </div>
                      <CardDescription>
                        {formatDistanceToNow(new Date(order.createdAt), { addSuffix: true })}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="pt-4">
                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <h3 className="font-medium flex items-center gap-2 mb-2">
                            <FileText className="h-4 w-4" /> Prescription
                          </h3>
                          <div>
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
                          <div className="mt-4">
                            <h3 className="font-medium flex items-center gap-2 mb-2">
                              <Phone className="h-4 w-4" /> Contact
                            </h3>
                            <p className="text-sm">{order.phone}</p>
                            {order.alternatePhone && (
                              <p className="text-sm text-muted-foreground">Alt: {order.alternatePhone}</p>
                            )}
                          </div>
                        </div>
                        <div>
                          <h3 className="font-medium mb-2">Delivery Address</h3>
                          <div className="text-sm">
                            <p>{order.address.street}</p>
                            <p>{order.address.city}, {order.address.state} {order.address.zipCode}</p>
                            {order.address.landmark && <p>Landmark: {order.address.landmark}</p>}
                          </div>
                          <div className="mt-6 space-x-3 flex">
                            <Button 
                              className="bg-medical-green hover:bg-medical-green/90 flex-1"
                              onClick={() => handleApprove(order)}
                            >
                              <Check className="mr-1" /> Approve
                            </Button>
                            <Button 
                              variant="outline" 
                              className="border-red-500 text-red-500 hover:bg-red-50 flex-1"
                              onClick={() => handleReject(order)}
                            >
                              <X className="mr-1" /> Reject
                            </Button>
                          </div>
                          <Button 
                            variant="ghost" 
                            className="w-full mt-2"
                            onClick={() => navigate(`/admin/order/${order.id}`)}
                          >
                            View Details
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Orders</CardTitle>
          <CardDescription>View all orders in the system</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {orders.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No orders found
              </div>
            ) : (
              orders.map((order) => (
                <div 
                  key={order.id}
                  className="flex justify-between items-center p-3 border rounded-md hover:bg-muted/50 cursor-pointer"
                  onClick={() => navigate(`/admin/order/${order.id}`)}
                >
                  <div>
                    <p className="font-medium">Order #{order.id.slice(-6)}</p>
                    <p className="text-sm text-muted-foreground">
                      {formatDistanceToNow(new Date(order.createdAt), { addSuffix: true })}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge status={order.status} />
                    <Button variant="ghost" size="sm">Details</Button>
                  </div>
                </div>
              ))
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
      return <Badge variant="outline" className="bg-amber-100 text-amber-800">Pending</Badge>;
    case 'approved':
      return <Badge variant="outline" className="bg-green-100 text-green-800">Approved</Badge>;
    case 'rejected':
      return <Badge variant="outline" className="bg-red-100 text-red-800">Rejected</Badge>;
    case 'delivered':
      return <Badge variant="outline" className="bg-blue-100 text-blue-800">Delivered</Badge>;
    default:
      return null;
  }
};

export default AdminOrdersPage;
