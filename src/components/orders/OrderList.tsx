
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Order } from '@/contexts/OrderContext';
import { formatDistanceToNow } from 'date-fns';
import { Package } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';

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

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="text-xl">My Orders</CardTitle>
        <CardDescription>
          Track and manage your medication orders
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {orders.map((order) => (
            <Card 
              key={order.id} 
              className="bg-muted/50 hover:bg-accent cursor-pointer"
              onClick={() => navigate(`/order/${order.id}`)}
            >
              <CardContent className="p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium">Order #{order.id.slice(-6)}</p>
                    <p className="text-sm text-muted-foreground">
                      {formatDistanceToNow(new Date(order.createdAt), { addSuffix: true })}
                    </p>
                    <div className="mt-2">
                      <StatusBadge status={order.status} />
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm">{order.address.street}</p>
                    <p className="text-sm text-muted-foreground">
                      {order.address.city}, {order.address.state}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

// Helper component for status badges
const StatusBadge: React.FC<{ status: Order['status'] }> = ({ status }) => {
  switch (status) {
    case 'pending':
      return <Badge variant="outline" className="text-amber-500 border-amber-500">Pending approval</Badge>;
    case 'approved':
      return <Badge variant="outline" className="text-medical-green border-medical-green">Approved</Badge>;
    case 'rejected':
      return <Badge variant="outline" className="text-red-500 border-red-500">Rejected</Badge>;
    case 'delivered':
      return <Badge variant="outline" className="text-medical-blue border-medical-blue">Delivered</Badge>;
    default:
      return null;
  }
};

export default OrderList;
