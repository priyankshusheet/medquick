-- Create enum for payment methods
CREATE TYPE public.payment_method AS ENUM ('cash', 'card', 'upi');

-- Create enum for billing status
CREATE TYPE public.billing_status AS ENUM ('pending', 'completed', 'refunded', 'partial_refund');

-- Create enum for HMIS prescription status
CREATE TYPE public.hmis_status AS ENUM ('synced', 'billed', 'cancelled', 'pending');

-- Medicines Master Table
CREATE TABLE public.medicines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    generic_name TEXT,
    manufacturer TEXT,
    hsn_code TEXT,
    gst_rate DECIMAL(5,2) DEFAULT 12.00,
    unit TEXT DEFAULT 'strip',
    barcode TEXT UNIQUE,
    category TEXT,
    requires_prescription BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Inventory Batches Table (batch-wise stock tracking)
CREATE TABLE public.inventory_batches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    medicine_id UUID REFERENCES public.medicines(id) ON DELETE CASCADE NOT NULL,
    batch_number TEXT NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 0,
    purchase_price DECIMAL(10,2) NOT NULL,
    selling_price DECIMAL(10,2) NOT NULL,
    mrp DECIMAL(10,2) NOT NULL,
    expiry_date DATE NOT NULL,
    manufacture_date DATE,
    supplier TEXT,
    purchase_date DATE DEFAULT CURRENT_DATE,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Billing/Sales Table
CREATE TABLE public.bills (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bill_number TEXT UNIQUE NOT NULL,
    patient_name TEXT,
    patient_phone TEXT,
    patient_address TEXT,
    hmis_prescription_id UUID,
    subtotal DECIMAL(12,2) NOT NULL DEFAULT 0,
    gst_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
    discount_amount DECIMAL(12,2) DEFAULT 0,
    total_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
    payment_method payment_method DEFAULT 'cash',
    status billing_status DEFAULT 'completed',
    notes TEXT,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Bill Items Table
CREATE TABLE public.bill_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bill_id UUID REFERENCES public.bills(id) ON DELETE CASCADE NOT NULL,
    medicine_id UUID REFERENCES public.medicines(id) NOT NULL,
    batch_id UUID REFERENCES public.inventory_batches(id) NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    gst_rate DECIMAL(5,2) NOT NULL,
    gst_amount DECIMAL(10,2) NOT NULL,
    discount DECIMAL(10,2) DEFAULT 0,
    total DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- HMIS Prescriptions Table (synced from hospital)
CREATE TABLE public.hmis_prescriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    hmis_id TEXT UNIQUE NOT NULL,
    patient_id TEXT NOT NULL,
    patient_name TEXT NOT NULL,
    patient_phone TEXT,
    patient_address TEXT,
    doctor_name TEXT NOT NULL,
    doctor_department TEXT,
    prescription_date TIMESTAMP WITH TIME ZONE NOT NULL,
    status hmis_status DEFAULT 'synced',
    synced_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    billed_at TIMESTAMP WITH TIME ZONE,
    bill_id UUID REFERENCES public.bills(id),
    raw_data JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- HMIS Prescription Items (medicines in prescription)
CREATE TABLE public.hmis_prescription_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    prescription_id UUID REFERENCES public.hmis_prescriptions(id) ON DELETE CASCADE NOT NULL,
    medicine_name TEXT NOT NULL,
    medicine_id UUID REFERENCES public.medicines(id),
    dosage TEXT,
    frequency TEXT,
    duration TEXT,
    quantity INTEGER,
    is_available BOOLEAN DEFAULT false,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Stock Adjustments Table (for expired/damaged items)
CREATE TABLE public.stock_adjustments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_id UUID REFERENCES public.inventory_batches(id) ON DELETE CASCADE NOT NULL,
    adjustment_type TEXT NOT NULL, -- 'expired', 'damaged', 'lost', 'returned'
    quantity INTEGER NOT NULL,
    reason TEXT,
    adjusted_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Purchase Records Table
CREATE TABLE public.purchases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_number TEXT NOT NULL,
    supplier_name TEXT NOT NULL,
    supplier_gstin TEXT,
    purchase_date DATE DEFAULT CURRENT_DATE,
    subtotal DECIMAL(12,2) NOT NULL DEFAULT 0,
    gst_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
    total_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
    notes TEXT,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- OCR Scanned Prescriptions Table
CREATE TABLE public.scanned_prescriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    image_url TEXT,
    extracted_text TEXT,
    extracted_medicines JSONB,
    patient_name TEXT,
    doctor_name TEXT,
    prescription_date DATE,
    processed_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.medicines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bill_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hmis_prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hmis_prescription_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_adjustments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scanned_prescriptions ENABLE ROW LEVEL SECURITY;

-- RLS Policies - Allow authenticated users to access pharmacy data
CREATE POLICY "Authenticated users can view medicines" ON public.medicines FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can manage medicines" ON public.medicines FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can view inventory" ON public.inventory_batches FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can manage inventory" ON public.inventory_batches FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can view bills" ON public.bills FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can manage bills" ON public.bills FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can view bill items" ON public.bill_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can manage bill items" ON public.bill_items FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can view HMIS prescriptions" ON public.hmis_prescriptions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can manage HMIS prescriptions" ON public.hmis_prescriptions FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can view HMIS items" ON public.hmis_prescription_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can manage HMIS items" ON public.hmis_prescription_items FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can view adjustments" ON public.stock_adjustments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can manage adjustments" ON public.stock_adjustments FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can view purchases" ON public.purchases FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can manage purchases" ON public.purchases FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can view scanned prescriptions" ON public.scanned_prescriptions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can manage scanned prescriptions" ON public.scanned_prescriptions FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Create function for auto-generating bill numbers
CREATE OR REPLACE FUNCTION public.generate_bill_number()
RETURNS TRIGGER AS $$
BEGIN
    NEW.bill_number := 'BILL-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD(NEXTVAL('bill_number_seq')::TEXT, 4, '0');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE SEQUENCE IF NOT EXISTS bill_number_seq START 1;

CREATE TRIGGER set_bill_number
    BEFORE INSERT ON public.bills
    FOR EACH ROW
    WHEN (NEW.bill_number IS NULL)
    EXECUTE FUNCTION public.generate_bill_number();

-- Create indexes for performance
CREATE INDEX idx_inventory_medicine ON public.inventory_batches(medicine_id);
CREATE INDEX idx_inventory_expiry ON public.inventory_batches(expiry_date);
CREATE INDEX idx_bills_date ON public.bills(created_at);
CREATE INDEX idx_medicines_barcode ON public.medicines(barcode);
CREATE INDEX idx_hmis_status ON public.hmis_prescriptions(status);