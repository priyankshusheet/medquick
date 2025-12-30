/* ============================================================================
 * ORDER CONTEXT - CUSTOMER MEDICINE DELIVERY MODULE
 * ============================================================================
 * 
 * PURPOSE: This context manages customer orders for the B2C medicine delivery
 * feature, including order placement, tracking, and delivery management.
 * 
 * CURRENT STATUS: PARTIALLY ACTIVE
 * - Still used by admin order management (AdminOrdersPage, AdminOrderDetailPage)
 * - Customer-facing order features are disabled in App.tsx routes
 * 
 * REASON FOR KEEPING: 
 * - Admin still needs to view and manage orders
 * - HMIS integration will create orders that admins need to track
 * - Return management features depend on this context
 * 
 * B2B INTEGRATION NOTES:
 * - In B2B SaaS mode, "orders" become internal pharmacy/hospital bills
 * - Customer delivery features can be re-enabled as optional add-on
 * - Consider renaming to "TransactionContext" for B2B clarity
 * 
 * FUTURE ENHANCEMENTS FOR B2B:
 * - Add tenant_id for multi-pharmacy support
 * - Add pharmacy_id to link orders to specific locations
 * - Integrate with HMIS prescription webhook events
 * ============================================================================
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { toast } from '@/components/ui/sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './AuthContext';
import { RealtimeChannel } from '@supabase/supabase-js';

export type OrderStatus = 'pending' | 'approved' | 'processing' | 'out_for_delivery' | 'delivered' | 'cancelled' | 'rejected';

export type Address = {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  landmark?: string;
};

export type OrderTracking = {
  id: string;
  order_id: string;
  status: string;
  title: string;
  description: string | null;
  location: string | null;
  timestamp: string;
};

export type ReturnRequest = {
  id: string;
  return_number: string;
  order_id: string;
  return_type: 'return' | 'replace';
  status: 'pending' | 'approved' | 'rejected' | 'picked_up' | 'refunded' | 'replaced';
  reason: string;
  reason_category: string;
  photo_urls: string[];
  items: any[];
  refund_amount: number;
  refund_status: string;
  created_at: string;
  processed_at: string | null;
  rejection_reason: string | null;
};

export type Order = {
  id: string;
  order_number?: string;
  userId: string;
  user_id?: string;
  prescriptionUrl: string;
  prescription_url?: string;
  address: Address;
  phone: string;
  alternatePhone?: string;
  status: OrderStatus;
  createdAt: string;
  created_at?: string;
  notes?: string;
  
  // Extended fields
  customer_name?: string;
  customer_phone?: string;
  address_line1?: string;
  city?: string;
  state?: string;
  pincode?: string;
  landmark?: string;
  status_history?: any[];
  assigned_delivery_partner?: string | null;
  delivery_partner_phone?: string | null;
  estimated_delivery?: string | null;
  delivered_at?: string | null;
  subtotal?: number;
  gst_amount?: number;
  delivery_charge?: number;
  total_amount?: number;
  payment_status?: string;
  tracking?: OrderTracking[];
  return_requests?: ReturnRequest[];
  items?: any[];
};

type CreateOrderData = {
  prescriptionUrl: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  alternatePhone?: string;
  address: Address;
  customerNotes?: string;
};

type CreateReturnData = {
  orderId: string;
  returnType: 'return' | 'replace';
  reason: string;
  reasonCategory: string;
  photoUrls: string[];
  items: { item_id: string; batch_id: string; quantity: number; reason: string }[];
  additionalNotes?: string;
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
  canRequestReturn: (orderId: string) => boolean;
  createReturnRequest: (data: CreateReturnData) => Promise<ReturnRequest | null>;
  getReturnRequests: (orderId?: string) => ReturnRequest[];
  refreshOrders: () => Promise<void>;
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
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch orders from Supabase or localStorage
  const fetchOrders = useCallback(async () => {
    // First try localStorage for demo compatibility
    const storedOrders = localStorage.getItem('medOrders');
    if (storedOrders) {
      setOrders(JSON.parse(storedOrders));
    }

    if (!user) {
      setIsLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('customer_orders' as any)
        .select(`
          *,
          tracking:order_tracking(*),
          return_requests(*),
          items:customer_order_items(*)
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (!error && data && data.length > 0) {
        // Convert DB format to app format
        const formattedOrders = (data as any[]).map(o => ({
          id: o.id,
          order_number: o.order_number,
          userId: o.user_id,
          user_id: o.user_id,
          prescriptionUrl: o.prescription_url,
          prescription_url: o.prescription_url,
          address: {
            street: o.address_line1,
            city: o.city,
            state: o.state,
            zipCode: o.pincode,
            landmark: o.landmark
          },
          phone: o.customer_phone,
          alternatePhone: o.alternate_phone,
          status: o.status as OrderStatus,
          createdAt: o.created_at,
          created_at: o.created_at,
          notes: o.customer_notes,
          customer_name: o.customer_name,
          customer_phone: o.customer_phone,
          address_line1: o.address_line1,
          city: o.city,
          state: o.state,
          pincode: o.pincode,
          landmark: o.landmark,
          status_history: o.status_history,
          assigned_delivery_partner: o.assigned_delivery_partner,
          delivery_partner_phone: o.delivery_partner_phone,
          estimated_delivery: o.estimated_delivery,
          delivered_at: o.delivered_at,
          subtotal: o.subtotal,
          gst_amount: o.gst_amount,
          delivery_charge: o.delivery_charge,
          total_amount: o.total_amount,
          payment_status: o.payment_status,
          tracking: o.tracking,
          return_requests: o.return_requests,
          items: o.items
        }));
        setOrders(formattedOrders);
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  // Set up realtime subscription
  useEffect(() => {
    let channel: RealtimeChannel | null = null;

    fetchOrders();

    if (user) {
      // Subscribe to realtime updates
      channel = supabase
        .channel('orders-realtime')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'customer_orders'
          },
          (payload) => {
            console.log('Order update received:', payload);
            if (payload.eventType === 'UPDATE') {
              // Show notification for status changes
              if (payload.old?.status !== payload.new?.status) {
                const statusMessages: Record<string, string> = {
                  approved: '✅ Your order has been approved!',
                  processing: '📦 Your order is being prepared',
                  out_for_delivery: '🚚 Your order is out for delivery!',
                  delivered: '✅ Your order has been delivered!',
                  cancelled: '❌ Your order has been cancelled'
                };
                toast.info(statusMessages[payload.new.status] || 'Order status updated');
              }
              fetchOrders();
            } else {
              fetchOrders();
            }
          }
        )
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'return_requests'
          },
          (payload) => {
            console.log('Return request update:', payload);
            if (payload.eventType === 'UPDATE' && payload.old?.status !== payload.new?.status) {
              const statusMessages: Record<string, string> = {
                approved: '✅ Your return request has been approved!',
                rejected: '❌ Your return request was rejected',
                picked_up: '📦 Return items picked up',
                refunded: '💰 Refund processed successfully!',
                replaced: '🔄 Replacement order created'
              };
              toast.info(statusMessages[payload.new.status] || 'Return status updated');
            }
            fetchOrders();
          }
        )
        .subscribe();
    }

    return () => {
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [user, fetchOrders]);

  // Save orders to localStorage whenever they change (for demo compatibility)
  useEffect(() => {
    if (orders.length > 0) {
      localStorage.setItem('medOrders', JSON.stringify(orders));
    }
  }, [orders]);

  const refreshOrders = async () => {
    await fetchOrders();
  };

  const createOrder = async (
    userId: string, 
    prescriptionUrl: string, 
    address: Address, 
    phone: string, 
    alternatePhone?: string
  ): Promise<Order | null> => {
    setIsLoading(true);
    try {
      // Try to create in Supabase first
      if (user) {
        const orderNumber = `ORD-${Date.now()}`;
        const newOrderData = {
          user_id: user.id,
          order_number: orderNumber,
          prescription_url: prescriptionUrl,
          customer_name: user.name || 'Customer',
          customer_phone: phone,
          address_line1: address.street,
          city: address.city,
          state: address.state,
          pincode: address.zipCode,
          landmark: address.landmark,
          status: 'pending',
          status_history: [{ status: 'pending', timestamp: new Date().toISOString() }]
        };

        const { data, error } = await supabase
          .from('customer_orders' as any)
          .insert(newOrderData)
          .select()
          .single();

        if (!error && data) {
          toast.success('Order placed successfully');
          await fetchOrders();
          return data as unknown as Order;
        }
      }

      // Fallback to local storage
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
      
      setOrders(prev => [newOrder, ...prev]);
      toast.success('Order placed successfully');
      return newOrder;
    } catch (error) {
      toast.error('Failed to place order');
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const updateOrderStatus = async (orderId: string, status: Order['status']) => {
    try {
      // Try Supabase update
      const { error } = await supabase
        .from('customer_orders' as any)
        .update({ 
          status, 
          updated_at: new Date().toISOString(),
          delivered_at: status === 'delivered' ? new Date().toISOString() : undefined
        })
        .eq('id', orderId);

      if (error) {
        console.error('Supabase update error:', error);
      }
    } catch (e) {
      console.error('Error updating order:', e);
    }

    // Always update local state
    setOrders(prev => 
      prev.map(order => 
        order.id === orderId ? { 
          ...order, 
          status,
          delivered_at: status === 'delivered' ? new Date().toISOString() : order.delivered_at
        } : order
      )
    );
    toast.success(`Order status updated to ${status}`);
  };

  const getOrderById = (orderId: string) => {
    return orders.find(order => order.id === orderId);
  };

  const canRequestReturn = (orderId: string): boolean => {
    const order = orders.find(o => o.id === orderId);
    if (!order || order.status !== 'delivered') {
      return false;
    }

    const deliveryDate = order.delivered_at ? new Date(order.delivered_at) : null;
    if (!deliveryDate) {
      return false;
    }

    // Check if within 2 days (48 hours) of delivery
    const now = new Date();
    const hoursSinceDelivery = (now.getTime() - deliveryDate.getTime()) / (1000 * 60 * 60);
    return hoursSinceDelivery <= 48;
  };

  const createReturnRequest = async (data: CreateReturnData): Promise<ReturnRequest | null> => {
    if (!user) {
      toast.error('Please login to request a return');
      return null;
    }

    if (!canRequestReturn(data.orderId)) {
      toast.error('Return window has expired (2 days after delivery)');
      return null;
    }

    if (data.photoUrls.length === 0) {
      toast.error('Please upload at least one photo of the items');
      return null;
    }

    try {
      const returnNumber = `RTN-${Date.now()}`;
      const returnRequest = {
        return_number: returnNumber,
        order_id: data.orderId,
        user_id: user.id,
        return_type: data.returnType,
        reason: data.reason,
        reason_category: data.reasonCategory,
        photo_urls: data.photoUrls,
        items: data.items,
        additional_notes: data.additionalNotes,
        status: 'pending'
      };

      const { data: result, error } = await supabase
        .from('return_requests' as any)
        .insert(returnRequest)
        .select()
        .single();

      if (error) {
        console.error('Error creating return request:', error);
        toast.error('Failed to create return request');
        return null;
      }

      toast.success('Return request submitted successfully!');
      await fetchOrders();
      return result as unknown as ReturnRequest;
    } catch (error) {
      console.error('Error creating return request:', error);
      toast.error('Failed to create return request');
      return null;
    }
  };

  const getReturnRequests = (orderId?: string): ReturnRequest[] => {
    if (orderId) {
      const order = orders.find(o => o.id === orderId);
      return (order?.return_requests as ReturnRequest[]) || [];
    }
    return orders.flatMap(o => (o.return_requests as ReturnRequest[]) || []);
  };

  return (
    <OrderContext.Provider value={{ 
      orders, 
      isLoading, 
      createOrder, 
      updateOrderStatus, 
      getOrderById,
      canRequestReturn,
      createReturnRequest,
      getReturnRequests,
      refreshOrders
    }}>
      {children}
    </OrderContext.Provider>
  );
};
