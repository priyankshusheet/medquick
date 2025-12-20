
import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useOrders } from '@/contexts/OrderContext';
import OrderDetail from '@/components/orders/OrderDetail';
import { Button } from '@/components/ui/button';

const OrderDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const { getOrderById, isLoading } = useOrders();
  const navigate = useNavigate();
  const isAdminView = window.location.pathname.includes('/admin');

  const order = id ? getOrderById(id) : undefined;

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
    <div className="max-w-2xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Order Details</h1>
        <Button 
          variant="outline" 
          onClick={() => navigate(isAdminView ? '/admin/orders' : '/orders')}
        >
          Back to Orders
        </Button>
      </div>
      
      <OrderDetail order={order} showAdminControls={isAdminView} />
    </div>
  );
};

export default OrderDetailPage;
