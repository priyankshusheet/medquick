-- Create app_role enum for staff roles
CREATE TYPE public.app_role AS ENUM ('admin', 'staff', 'user');

-- Create user_roles table for proper role management
CREATE TABLE public.user_roles (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL,
    role app_role NOT NULL,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    UNIQUE (user_id, role)
);

-- Enable RLS on user_roles
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Create security definer function to check roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- RLS policies for user_roles
CREATE POLICY "Admins can manage all roles"
ON public.user_roles
FOR ALL
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view their own roles"
ON public.user_roles
FOR SELECT
USING (auth.uid() = user_id);

-- Create patients table for detailed patient collection
CREATE TABLE public.patients (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    mobile text NOT NULL,
    gender text,
    age integer,
    address text,
    abha_address text,
    abha_number text,
    email text,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS on patients
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;

-- Policies for patients table
CREATE POLICY "Authenticated users can view patients"
ON public.patients
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can manage patients"
ON public.patients
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- Create vendors table for purchase tracking
CREATE TABLE public.vendors (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    gstin text,
    phone text,
    email text,
    address text,
    contact_person text,
    notes text,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS on vendors
ALTER TABLE public.vendors ENABLE ROW LEVEL SECURITY;

-- Policies for vendors table
CREATE POLICY "Authenticated users can view vendors"
ON public.vendors
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can manage vendors"
ON public.vendors
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- Add vendor_id to purchases table
ALTER TABLE public.purchases 
ADD COLUMN vendor_id uuid REFERENCES public.vendors(id);

-- Create purchase_items table for detailed purchase line items
CREATE TABLE public.purchase_items (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    purchase_id uuid NOT NULL REFERENCES public.purchases(id) ON DELETE CASCADE,
    medicine_id uuid NOT NULL REFERENCES public.medicines(id),
    batch_id uuid REFERENCES public.inventory_batches(id),
    quantity integer NOT NULL,
    unit_price numeric NOT NULL,
    gst_rate numeric DEFAULT 12,
    gst_amount numeric NOT NULL DEFAULT 0,
    total numeric NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);

-- Enable RLS on purchase_items
ALTER TABLE public.purchase_items ENABLE ROW LEVEL SECURITY;

-- Policies for purchase_items table
CREATE POLICY "Authenticated users can view purchase items"
ON public.purchase_items
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can manage purchase items"
ON public.purchase_items
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- Add patient_id to bills table for linking bills to patients
ALTER TABLE public.bills
ADD COLUMN patient_id uuid REFERENCES public.patients(id);

-- Add patient gender and age to bills for quick reference
ALTER TABLE public.bills
ADD COLUMN patient_gender text,
ADD COLUMN patient_age integer;

-- Create trigger for patients updated_at
CREATE TRIGGER update_patients_updated_at
BEFORE UPDATE ON public.patients
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create trigger for vendors updated_at  
CREATE TRIGGER update_vendors_updated_at
BEFORE UPDATE ON public.vendors
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create staff_users table for staff login (separate from Supabase auth)
CREATE TABLE public.staff_users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email text UNIQUE NOT NULL,
    password_hash text NOT NULL,
    name text NOT NULL,
    phone text,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS on staff_users
ALTER TABLE public.staff_users ENABLE ROW LEVEL SECURITY;

-- Policies for staff_users table
CREATE POLICY "Public can check staff status"
ON public.staff_users
FOR SELECT
USING (true);

-- Create function to verify staff password
CREATE OR REPLACE FUNCTION public.verify_staff_password(email_input text, password_input text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  stored_password text;
BEGIN
  SELECT password_hash INTO stored_password
  FROM public.staff_users
  WHERE email = email_input AND is_active = true;
  
  IF stored_password IS NULL THEN
    RETURN false;
  END IF;
  
  RETURN stored_password = password_input;
END;
$$;

-- Create trigger for staff_users updated_at
CREATE TRIGGER update_staff_users_updated_at
BEFORE UPDATE ON public.staff_users
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Insert sample staff user
INSERT INTO public.staff_users (email, password_hash, name, phone)
VALUES ('staff@medishield.com', 'staff123', 'Staff User', '9876543210');

-- Insert sample patients
INSERT INTO public.patients (name, mobile, gender, age, address, abha_address, abha_number) VALUES
('Rajesh Kumar', '9876543210', 'Male', 45, '123 Main Street, Delhi', 'rajesh.kumar@abdm', '14-1234-5678-9012'),
('Priya Sharma', '9876543211', 'Female', 32, '456 Park Avenue, Mumbai', 'priya.sharma@abdm', '14-2345-6789-0123'),
('Amit Singh', '9876543212', 'Male', 28, '789 Lake View, Bangalore', NULL, NULL);

-- Insert sample vendors
INSERT INTO public.vendors (name, gstin, phone, email, address, contact_person) VALUES
('PharmaCorp India', '29AABCU9603R1ZM', '080-12345678', 'sales@pharmacorp.in', '100 Industrial Area, Bangalore', 'Mr. Suresh'),
('MediSupply Co', '27AAACM3456N1Z1', '022-87654321', 'orders@medisupply.com', '200 Commerce Street, Mumbai', 'Ms. Anita'),
('Healthcare Distributors', '07AADCH1234M1ZP', '011-56781234', 'contact@healthcare.in', '300 Pharma Lane, Delhi', 'Mr. Vikram');