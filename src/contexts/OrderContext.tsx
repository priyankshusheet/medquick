
import React, { createContext, useContext, useState, useEffect } from 'react';
import { toast } from '@/components/ui/sonner';

export type Address = {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  landmark?: string;
};

export type Order = {
  id: string;
  userId: string;
  prescriptionUrl: string;
  address: Address;
  phone: string;
  alternatePhone?: string;
  status: 'pending' | 'approved' | 'rejected' | 'delivered';
  createdAt: string;
  notes?: string;
};

type OrderContextType = {
  orders: Order[];
  isLoading: boolean;
  createOrder: (
    userId: string, 
    prescriptionUrl: string, 
    address: Address, 
    phone: string, 
    alternatePhone?: string
  ) => Promise<Order | null>;
  updateOrderStatus: (orderId: string, status: Order['status']) => void;
  getOrderById: (orderId: string) => Order | undefined;
};

const OrderContext = createContext<OrderContextType | undefined>(undefined);

export const useOrders = () => {
  const context = useContext(OrderContext);
  if (!context) {
    throw new Error('useOrders must be used within an OrderProvider');
  }
  return context;
};

export const OrderProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Load orders from localStorage
    const storedOrders = localStorage.getItem('medOrders');
    if (storedOrders) {
      setOrders(JSON.parse(storedOrders));
    }
    setIsLoading(false);
  }, []);

  // Save orders to localStorage whenever they change
  useEffect(() => {
    if (orders.length > 0) {
      localStorage.setItem('medOrders', JSON.stringify(orders));
    }
  }, [orders]);

  const createOrder = async (
    userId: string, 
    prescriptionUrl: string, 
    address: Address, 
    phone: string, 
    alternatePhone?: string
  ): Promise<Order | null> => {
    setIsLoading(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const newOrder: Order = {
        id: 'order-' + Date.now(),
        userId,
        prescriptionUrl,
        address,
        phone,
        alternatePhone,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      
      setOrders(prev => [...prev, newOrder]);
      toast.success('Order placed successfully');
      return newOrder;
    } catch (error) {
      toast.error('Failed to place order');
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const updateOrderStatus = (orderId: string, status: Order['status']) => {
    setOrders(prev => 
      prev.map(order => 
        order.id === orderId ? { ...order, status } : order
      )
    );
    toast.success(`Order status updated to ${status}`);
  };

  const getOrderById = (orderId: string) => {
    return orders.find(order => order.id === orderId);
  };

  return (
    <OrderContext.Provider value={{ orders, isLoading, createOrder, updateOrderStatus, getOrderById }}>
      {children}
    </OrderContext.Provider>
  );
};
