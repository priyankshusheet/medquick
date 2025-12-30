-- =============================================
-- ORDERS, TRACKING & RETURNS SYSTEM
-- =============================================

-- Create enum for order status
DO $$ BEGIN
    CREATE TYPE public.order_status AS ENUM ('pending', 'approved', 'processing', 'out_for_delivery', 'delivered', 'cancelled');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Create enum for return request status
DO $$ BEGIN
    CREATE TYPE public.return_request_status AS ENUM ('pending', 'approved', 'rejected', 'picked_up', 'refunded', 'replaced');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- =============================================
-- CUSTOMER ORDERS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS public.customer_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    order_number TEXT UNIQUE NOT NULL,
    prescription_url TEXT,
    prescription_type TEXT DEFAULT 'image', -- 'image' or 'pdf'
    
    -- Customer Details
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    customer_email TEXT,
    alternate_phone TEXT,
    
    -- Address
    address_line1 TEXT NOT NULL,
    address_line2 TEXT,
    city TEXT NOT NULL,
    state TEXT NOT NULL,
    pincode TEXT NOT NULL,
    landmark TEXT,
    
    -- Order Status
    status order_status DEFAULT 'pending',
    status_history JSONB DEFAULT '[]'::jsonb,
    
    -- Tracking Info
    assigned_delivery_partner TEXT,
    delivery_partner_phone TEXT,
    estimated_delivery TIMESTAMP WITH TIME ZONE,
    actual_delivery TIMESTAMP WITH TIME ZONE,
    delivery_otp TEXT,
    
    -- Pricing
    subtotal DECIMAL(12,2) DEFAULT 0,
    gst_amount DECIMAL(12,2) DEFAULT 0,
    delivery_charge DECIMAL(12,2) DEFAULT 0,
    discount_amount DECIMAL(12,2) DEFAULT 0,
    total_amount DECIMAL(12,2) DEFAULT 0,
    
    -- Payment
    payment_status TEXT DEFAULT 'pending', -- pending, paid, refunded
    payment_method TEXT,
    payment_id TEXT,
    
    -- Notes
    customer_notes TEXT,
    admin_notes TEXT,
    rejection_reason TEXT,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    approved_at TIMESTAMP WITH TIME ZONE,
    processed_at TIMESTAMP WITH TIME ZONE,
    out_for_delivery_at TIMESTAMP WITH TIME ZONE,
    delivered_at TIMESTAMP WITH TIME ZONE,
    cancelled_at TIMESTAMP WITH TIME ZONE
);

-- Enable RLS
ALTER TABLE public.customer_orders ENABLE ROW LEVEL SECURITY;

-- Users can view their own orders
CREATE POLICY "Users can view their own orders" ON public.customer_orders 
    FOR SELECT USING (auth.uid() = user_id);

-- Users can create their own orders
CREATE POLICY "Users can create their own orders" ON public.customer_orders 
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Admin/Staff can view all orders
CREATE POLICY "Admin can view all orders" ON public.customer_orders 
    FOR SELECT TO authenticated USING (true);

-- Admin/Staff can update all orders
CREATE POLICY "Admin can update all orders" ON public.customer_orders 
    FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

-- =============================================
-- ORDER ITEMS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS public.customer_order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES public.customer_orders(id) ON DELETE CASCADE NOT NULL,
    medicine_id UUID REFERENCES public.medicines(id),
    medicine_name TEXT NOT NULL,
    batch_id UUID REFERENCES public.inventory_batches(id),
    batch_number TEXT,
    quantity INTEGER NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    gst_rate DECIMAL(5,2) DEFAULT 12.00,
    gst_amount DECIMAL(10,2) DEFAULT 0,
    discount DECIMAL(10,2) DEFAULT 0,
    total DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.customer_order_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their order items" ON public.customer_order_items 
    FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin can manage order items" ON public.customer_order_items 
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- =============================================
-- ORDER TRACKING TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS public.order_tracking (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES public.customer_orders(id) ON DELETE CASCADE NOT NULL,
    status TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    location TEXT,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_by UUID REFERENCES auth.users(id),
    metadata JSONB DEFAULT '{}'::jsonb
);

-- Enable RLS
ALTER TABLE public.order_tracking ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view order tracking" ON public.order_tracking 
    FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin can manage order tracking" ON public.order_tracking 
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- =============================================
-- RETURN REQUESTS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS public.return_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    return_number TEXT UNIQUE NOT NULL,
    order_id UUID REFERENCES public.customer_orders(id) NOT NULL,
    user_id UUID REFERENCES auth.users(id),
    
    -- Return Type
    return_type TEXT DEFAULT 'return', -- 'return' or 'replace'
    
    -- Status
    status return_request_status DEFAULT 'pending',
    
    -- Reason
    reason TEXT NOT NULL,
    reason_category TEXT, -- 'damaged', 'wrong_item', 'expired', 'quality', 'other'
    additional_notes TEXT,
    
    -- Photos (required for return)
    photo_urls JSONB DEFAULT '[]'::jsonb,
    
    -- Items being returned
    items JSONB DEFAULT '[]'::jsonb, -- [{item_id, quantity, reason}]
    
    -- Refund Details
    refund_amount DECIMAL(12,2) DEFAULT 0,
    refund_method TEXT,
    refund_id TEXT,
    refund_status TEXT DEFAULT 'pending', -- pending, processing, completed
    refunded_at TIMESTAMP WITH TIME ZONE,
    
    -- Replacement Details
    replacement_order_id UUID REFERENCES public.customer_orders(id),
    
    -- Processing
    processed_by UUID REFERENCES auth.users(id),
    processed_at TIMESTAMP WITH TIME ZONE,
    rejection_reason TEXT,
    
    -- Pickup
    pickup_scheduled_at TIMESTAMP WITH TIME ZONE,
    pickup_completed_at TIMESTAMP WITH TIME ZONE,
    pickup_partner TEXT,
    
    -- Stock Update
    stock_updated BOOLEAN DEFAULT false,
    stock_updated_at TIMESTAMP WITH TIME ZONE,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.return_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their return requests" ON public.return_requests 
    FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create return requests" ON public.return_requests 
    FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admin can view all return requests" ON public.return_requests 
    FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin can update return requests" ON public.return_requests 
    FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

-- =============================================
-- FUNCTIONS
-- =============================================

-- Function to generate order number
CREATE OR REPLACE FUNCTION public.generate_order_number()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  new_number TEXT;
  counter INTEGER;
BEGIN
  SELECT COUNT(*) + 1 INTO counter FROM public.customer_orders 
  WHERE DATE(created_at) = CURRENT_DATE;
  
  new_number := 'ORD-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD(counter::TEXT, 4, '0');
  RETURN new_number;
END;
$$;

-- Function to generate return number
CREATE OR REPLACE FUNCTION public.generate_return_request_number()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  new_number TEXT;
  counter INTEGER;
BEGIN
  SELECT COUNT(*) + 1 INTO counter FROM public.return_requests 
  WHERE DATE(created_at) = CURRENT_DATE;
  
  new_number := 'RTN-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD(counter::TEXT, 4, '0');
  RETURN new_number;
END;
$$;

-- Function to check if return is allowed (within 2 days of delivery)
CREATE OR REPLACE FUNCTION public.can_request_return(order_id_input UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
DECLARE
  delivery_date TIMESTAMP WITH TIME ZONE;
  is_delivered BOOLEAN;
BEGIN
  SELECT delivered_at, (status = 'delivered') INTO delivery_date, is_delivered
  FROM public.customer_orders
  WHERE id = order_id_input;
  
  IF NOT is_delivered OR delivery_date IS NULL THEN
    RETURN FALSE;
  END IF;
  
  -- Check if within 2 days (48 hours) of delivery
  RETURN (NOW() - delivery_date) <= INTERVAL '2 days';
END;
$$;

-- Function to add order tracking entry
CREATE OR REPLACE FUNCTION public.add_order_tracking(
  order_id_input UUID,
  status_input TEXT,
  title_input TEXT,
  description_input TEXT DEFAULT NULL,
  location_input TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
AS $$
DECLARE
  new_id UUID;
BEGIN
  INSERT INTO public.order_tracking (order_id, status, title, description, location)
  VALUES (order_id_input, status_input, title_input, description_input, location_input)
  RETURNING id INTO new_id;
  
  RETURN new_id;
END;
$$;

-- Function to update order status with tracking
CREATE OR REPLACE FUNCTION public.update_order_status(
  order_id_input UUID,
  new_status order_status,
  notes_input TEXT DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
DECLARE
  current_status order_status;
  status_title TEXT;
  status_desc TEXT;
BEGIN
  -- Get current status
  SELECT status INTO current_status FROM public.customer_orders WHERE id = order_id_input;
  
  -- Set title and description based on new status
  CASE new_status
    WHEN 'pending' THEN
      status_title := 'Order Placed';
      status_desc := 'Your order has been placed and is awaiting approval';
    WHEN 'approved' THEN
      status_title := 'Order Approved';
      status_desc := 'Your order has been approved by the pharmacy';
    WHEN 'processing' THEN
      status_title := 'Order Processing';
      status_desc := 'Your order is being prepared';
    WHEN 'out_for_delivery' THEN
      status_title := 'Out for Delivery';
      status_desc := 'Your order is on the way';
    WHEN 'delivered' THEN
      status_title := 'Order Delivered';
      status_desc := 'Your order has been delivered successfully';
    WHEN 'cancelled' THEN
      status_title := 'Order Cancelled';
      status_desc := COALESCE(notes_input, 'Your order has been cancelled');
    ELSE
      status_title := 'Status Updated';
      status_desc := 'Order status updated';
  END CASE;
  
  -- Update order status
  UPDATE public.customer_orders 
  SET 
    status = new_status,
    updated_at = NOW(),
    approved_at = CASE WHEN new_status = 'approved' THEN NOW() ELSE approved_at END,
    processed_at = CASE WHEN new_status = 'processing' THEN NOW() ELSE processed_at END,
    out_for_delivery_at = CASE WHEN new_status = 'out_for_delivery' THEN NOW() ELSE out_for_delivery_at END,
    delivered_at = CASE WHEN new_status = 'delivered' THEN NOW() ELSE delivered_at END,
    cancelled_at = CASE WHEN new_status = 'cancelled' THEN NOW() ELSE cancelled_at END,
    admin_notes = CASE WHEN notes_input IS NOT NULL THEN notes_input ELSE admin_notes END,
    status_history = status_history || jsonb_build_object(
      'status', new_status::TEXT,
      'timestamp', NOW()::TEXT,
      'notes', notes_input
    )
  WHERE id = order_id_input;
  
  -- Add tracking entry
  PERFORM public.add_order_tracking(order_id_input, new_status::TEXT, status_title, status_desc);
  
  RETURN TRUE;
END;
$$;

-- Function to process return and update stock
CREATE OR REPLACE FUNCTION public.process_return_stock_update(return_id_input UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
DECLARE
  return_record RECORD;
  item JSONB;
BEGIN
  -- Get return request
  SELECT * INTO return_record FROM public.return_requests WHERE id = return_id_input;
  
  IF return_record IS NULL THEN
    RETURN FALSE;
  END IF;
  
  -- Update stock for each item
  FOR item IN SELECT * FROM jsonb_array_elements(return_record.items)
  LOOP
    -- Increase inventory quantity
    UPDATE public.inventory_batches
    SET quantity = quantity + (item->>'quantity')::INTEGER
    WHERE id = (item->>'batch_id')::UUID;
  END LOOP;
  
  -- Mark stock as updated
  UPDATE public.return_requests
  SET stock_updated = TRUE, stock_updated_at = NOW()
  WHERE id = return_id_input;
  
  RETURN TRUE;
END;
$$;

-- =============================================
-- INDEXES
-- =============================================
CREATE INDEX IF NOT EXISTS idx_customer_orders_user ON public.customer_orders(user_id);
CREATE INDEX IF NOT EXISTS idx_customer_orders_status ON public.customer_orders(status);
CREATE INDEX IF NOT EXISTS idx_customer_orders_created ON public.customer_orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_tracking_order ON public.order_tracking(order_id);
CREATE INDEX IF NOT EXISTS idx_return_requests_order ON public.return_requests(order_id);
CREATE INDEX IF NOT EXISTS idx_return_requests_user ON public.return_requests(user_id);

-- =============================================
-- REALTIME SUBSCRIPTIONS
-- =============================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.customer_orders;
ALTER PUBLICATION supabase_realtime ADD TABLE public.order_tracking;
ALTER PUBLICATION supabase_realtime ADD TABLE public.return_requests;
