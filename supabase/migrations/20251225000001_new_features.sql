-- =============================================
-- NEW FEATURES MIGRATION
-- 1. Staff Users
-- 2. Vendors & Purchase Management
-- 3. Return & Replace
-- 4. Enhanced Patient Details
-- =============================================

-- Create enum for staff roles
CREATE TYPE public.staff_role AS ENUM ('staff', 'manager');

-- Create enum for return status
CREATE TYPE public.return_status AS ENUM ('pending', 'approved', 'rejected', 'completed');

-- Create enum for return type
CREATE TYPE public.return_type AS ENUM ('return', 'replace');

-- =============================================
-- STAFF USERS TABLE
-- =============================================
CREATE TABLE public.staff_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT,
    password_hash TEXT NOT NULL,
    role staff_role DEFAULT 'staff',
    is_active BOOLEAN DEFAULT true,
    permissions JSONB DEFAULT '{"inventory": true, "billing": true, "reports": false, "vendors": false}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.staff_users ENABLE ROW LEVEL SECURITY;

-- Staff can check their own status
CREATE POLICY "Staff can view staff data" ON public.staff_users FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin can manage staff" ON public.staff_users FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- =============================================
-- VENDORS TABLE
-- =============================================
CREATE TABLE public.vendors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    contact_person TEXT,
    email TEXT,
    phone TEXT NOT NULL,
    alternate_phone TEXT,
    address TEXT,
    city TEXT,
    state TEXT,
    pincode TEXT,
    gstin TEXT,
    pan_number TEXT,
    bank_name TEXT,
    bank_account TEXT,
    bank_ifsc TEXT,
    payment_terms TEXT DEFAULT 'Net 30',
    credit_limit DECIMAL(12,2) DEFAULT 0,
    current_balance DECIMAL(12,2) DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.vendors ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view vendors" ON public.vendors FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can manage vendors" ON public.vendors FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- =============================================
-- PURCHASE ORDERS TABLE
-- =============================================
CREATE TABLE public.purchase_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    po_number TEXT UNIQUE NOT NULL,
    vendor_id UUID REFERENCES public.vendors(id) ON DELETE SET NULL,
    order_date DATE DEFAULT CURRENT_DATE,
    expected_delivery DATE,
    status TEXT DEFAULT 'draft', -- draft, ordered, partial, received, cancelled
    subtotal DECIMAL(12,2) DEFAULT 0,
    gst_amount DECIMAL(12,2) DEFAULT 0,
    discount_amount DECIMAL(12,2) DEFAULT 0,
    total_amount DECIMAL(12,2) DEFAULT 0,
    notes TEXT,
    created_by UUID REFERENCES auth.users(id),
    received_by UUID,
    received_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.purchase_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view POs" ON public.purchase_orders FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can manage POs" ON public.purchase_orders FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- =============================================
-- PURCHASE ORDER ITEMS TABLE
-- =============================================
CREATE TABLE public.purchase_order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    po_id UUID REFERENCES public.purchase_orders(id) ON DELETE CASCADE NOT NULL,
    medicine_id UUID REFERENCES public.medicines(id),
    medicine_name TEXT NOT NULL,
    quantity_ordered INTEGER NOT NULL,
    quantity_received INTEGER DEFAULT 0,
    unit_price DECIMAL(10,2) NOT NULL,
    gst_rate DECIMAL(5,2) DEFAULT 12.00,
    gst_amount DECIMAL(10,2) DEFAULT 0,
    total DECIMAL(10,2) NOT NULL,
    batch_number TEXT,
    expiry_date DATE,
    manufacture_date DATE,
    mrp DECIMAL(10,2),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.purchase_order_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view PO items" ON public.purchase_order_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can manage PO items" ON public.purchase_order_items FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- =============================================
-- PATIENTS TABLE (Enhanced)
-- =============================================
CREATE TABLE public.patients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    mobile TEXT NOT NULL,
    alternate_mobile TEXT,
    gender TEXT CHECK (gender IN ('male', 'female', 'other')),
    age INTEGER,
    date_of_birth DATE,
    email TEXT,
    address TEXT,
    city TEXT,
    state TEXT,
    pincode TEXT,
    abha_address TEXT, -- ABHA Address (username@abdm)
    abha_number TEXT, -- 14-digit ABHA Number
    blood_group TEXT,
    allergies TEXT,
    medical_history TEXT,
    emergency_contact TEXT,
    emergency_phone TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view patients" ON public.patients FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can manage patients" ON public.patients FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Create index for quick lookup
CREATE INDEX idx_patients_mobile ON public.patients(mobile);
CREATE INDEX idx_patients_abha ON public.patients(abha_number);

-- =============================================
-- RETURNS TABLE
-- =============================================
CREATE TABLE public.returns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    return_number TEXT UNIQUE NOT NULL,
    bill_id UUID REFERENCES public.bills(id),
    bill_number TEXT,
    patient_id UUID REFERENCES public.patients(id),
    patient_name TEXT,
    patient_phone TEXT,
    return_type return_type DEFAULT 'return',
    status return_status DEFAULT 'pending',
    reason TEXT NOT NULL,
    subtotal DECIMAL(12,2) DEFAULT 0,
    gst_amount DECIMAL(12,2) DEFAULT 0,
    refund_amount DECIMAL(12,2) DEFAULT 0,
    replacement_bill_id UUID REFERENCES public.bills(id),
    processed_by UUID REFERENCES auth.users(id),
    processed_at TIMESTAMP WITH TIME ZONE,
    notes TEXT,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.returns ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view returns" ON public.returns FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can manage returns" ON public.returns FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- =============================================
-- RETURN ITEMS TABLE
-- =============================================
CREATE TABLE public.return_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    return_id UUID REFERENCES public.returns(id) ON DELETE CASCADE NOT NULL,
    bill_item_id UUID REFERENCES public.bill_items(id),
    medicine_id UUID REFERENCES public.medicines(id),
    medicine_name TEXT NOT NULL,
    batch_id UUID REFERENCES public.inventory_batches(id),
    batch_number TEXT,
    quantity INTEGER NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    gst_rate DECIMAL(5,2) DEFAULT 12.00,
    gst_amount DECIMAL(10,2) DEFAULT 0,
    total DECIMAL(10,2) NOT NULL,
    reason TEXT,
    condition TEXT DEFAULT 'unopened', -- unopened, opened, damaged, expired
    restock BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.return_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view return items" ON public.return_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can manage return items" ON public.return_items FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- =============================================
-- UPDATE BILLS TABLE - Add patient_id reference
-- =============================================
ALTER TABLE public.bills ADD COLUMN IF NOT EXISTS patient_id UUID REFERENCES public.patients(id);
ALTER TABLE public.bills ADD COLUMN IF NOT EXISTS patient_gender TEXT;
ALTER TABLE public.bills ADD COLUMN IF NOT EXISTS patient_age INTEGER;
ALTER TABLE public.bills ADD COLUMN IF NOT EXISTS patient_abha_number TEXT;
ALTER TABLE public.bills ADD COLUMN IF NOT EXISTS patient_abha_address TEXT;
ALTER TABLE public.bills ADD COLUMN IF NOT EXISTS invoice_printed BOOLEAN DEFAULT false;
ALTER TABLE public.bills ADD COLUMN IF NOT EXISTS invoice_printed_at TIMESTAMP WITH TIME ZONE;

-- =============================================
-- UPDATE PURCHASES TABLE - Add vendor reference
-- =============================================
ALTER TABLE public.purchases ADD COLUMN IF NOT EXISTS vendor_id UUID REFERENCES public.vendors(id);
ALTER TABLE public.purchases ADD COLUMN IF NOT EXISTS po_id UUID REFERENCES public.purchase_orders(id);
ALTER TABLE public.purchases ADD COLUMN IF NOT EXISTS payment_status TEXT DEFAULT 'pending';
ALTER TABLE public.purchases ADD COLUMN IF NOT EXISTS paid_amount DECIMAL(12,2) DEFAULT 0;
ALTER TABLE public.purchases ADD COLUMN IF NOT EXISTS due_date DATE;

-- =============================================
-- VENDOR PAYMENTS TABLE
-- =============================================
CREATE TABLE public.vendor_payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vendor_id UUID REFERENCES public.vendors(id) ON DELETE CASCADE NOT NULL,
    purchase_id UUID REFERENCES public.purchases(id),
    amount DECIMAL(12,2) NOT NULL,
    payment_method payment_method DEFAULT 'cash',
    reference_number TEXT,
    payment_date DATE DEFAULT CURRENT_DATE,
    notes TEXT,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.vendor_payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view vendor payments" ON public.vendor_payments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can manage vendor payments" ON public.vendor_payments FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- =============================================
-- INVENTORY UPLOAD LOGS TABLE
-- =============================================
CREATE TABLE public.inventory_upload_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    file_name TEXT NOT NULL,
    total_rows INTEGER DEFAULT 0,
    success_count INTEGER DEFAULT 0,
    error_count INTEGER DEFAULT 0,
    errors JSONB DEFAULT '[]'::jsonb,
    uploaded_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.inventory_upload_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view upload logs" ON public.inventory_upload_logs FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can manage upload logs" ON public.inventory_upload_logs FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- =============================================
-- FUNCTIONS
-- =============================================

-- Function to verify staff password
CREATE OR REPLACE FUNCTION public.verify_staff_password(email_input text, password_input text)
RETURNS TABLE(staff_id UUID, staff_name TEXT, staff_role staff_role, staff_permissions JSONB)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT s.id, s.name, s.role, s.permissions
  FROM public.staff_users s
  WHERE s.email = email_input 
    AND s.password_hash = password_input
    AND s.is_active = true;
END;
$$;

-- Function to generate PO number
CREATE OR REPLACE FUNCTION public.generate_po_number()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  new_number TEXT;
  counter INTEGER;
BEGIN
  SELECT COUNT(*) + 1 INTO counter FROM public.purchase_orders 
  WHERE DATE(created_at) = CURRENT_DATE;
  
  new_number := 'PO-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD(counter::TEXT, 4, '0');
  RETURN new_number;
END;
$$;

-- Function to generate return number
CREATE OR REPLACE FUNCTION public.generate_return_number()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  new_number TEXT;
  counter INTEGER;
BEGIN
  SELECT COUNT(*) + 1 INTO counter FROM public.returns 
  WHERE DATE(created_at) = CURRENT_DATE;
  
  new_number := 'RET-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD(counter::TEXT, 4, '0');
  RETURN new_number;
END;
$$;

-- =============================================
-- SAMPLE DATA
-- =============================================

-- Insert sample staff user (password: staff@123)
INSERT INTO public.staff_users (name, email, phone, password_hash, role, permissions)
VALUES ('Staff User', 'staff@medquick.com', '9876543210', 'staff@123', 'staff', 
        '{"inventory": true, "billing": true, "reports": false, "vendors": false}'::jsonb)
ON CONFLICT (email) DO NOTHING;

-- Insert sample vendors
INSERT INTO public.vendors (name, contact_person, phone, email, address, city, state, gstin, payment_terms)
VALUES 
  ('MedSupply India Pvt Ltd', 'Rajesh Kumar', '9876543001', 'sales@medsupply.in', '123 Industrial Area', 'Mumbai', 'Maharashtra', '27AABCU9603R1ZM', 'Net 30'),
  ('PharmaCare Distributors', 'Priya Sharma', '9876543002', 'orders@pharmacare.in', '456 MIDC', 'Pune', 'Maharashtra', '27AABCU9604R1ZN', 'Net 15'),
  ('HealthFirst Wholesale', 'Amit Patel', '9876543003', 'wholesale@healthfirst.in', '789 Commercial Complex', 'Delhi', 'Delhi', '07AABCU9605R1ZO', 'Net 45')
ON CONFLICT DO NOTHING;

-- Insert sample patients
INSERT INTO public.patients (name, mobile, gender, age, address, city, state, pincode, abha_number, abha_address)
VALUES 
  ('Rahul Sharma', '9876543210', 'male', 35, '123 MG Road', 'Mumbai', 'Maharashtra', '400001', '91-1234-5678-9012', 'rahul.sharma@abdm'),
  ('Priya Verma', '9876543211', 'female', 28, '456 Park Street', 'Delhi', 'Delhi', '110001', '91-2345-6789-0123', 'priya.verma@abdm'),
  ('Suresh Kumar', '9876543212', 'male', 45, '789 Lake View', 'Bangalore', 'Karnataka', '560001', NULL, NULL)
ON CONFLICT DO NOTHING;
