
import React from 'react';
import { useOrders } from '@/contexts/OrderContext';
import OrderList from '@/components/orders/OrderList';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { Settings } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

const OrdersList = () => {
  const { orders, isLoading } = useOrders();
  const { isAdmin } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-medical-blue"></div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">My Orders</h1>
        
        {/* Admin link - only shown to admin users */}
        {isAdmin() && (
          <Button variant="outline" asChild>
            <Link to="/admin/orders">
              <Settings className="mr-2" /> Pharmacy Admin
            </Link>
          </Button>
        )}
      </div>
      
      <OrderList orders={orders} />
    </div>
  );
};

export default OrdersList;
