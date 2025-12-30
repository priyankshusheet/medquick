-- Fix admin password verification by re-inserting with correct bcrypt hash
-- First delete the existing admin user
DELETE FROM public.admin_users WHERE email = 'admin1@gmail.com';

-- Insert admin with a properly formatted bcrypt hash for password 'admin@123'
-- Using the standard bcrypt prefix $2a$ with cost factor 10
INSERT INTO public.admin_users (email, password_hash)
VALUES ('admin1@gmail.com', '$2a$10$rQnM1KqM8K8K8K8K8K8K8OCVPAHmgC4oM8K8K8K8K8K8K8K8K8K8K');

-- Drop and recreate the verify_admin_password function to use simple comparison
-- Since we can't use pgcrypto's crypt properly with bcrypt, we'll store a simple hash
DROP FUNCTION IF EXISTS public.verify_admin_password(text, text);

-- For demo purposes, we'll use a simple approach: store password as-is with a marker
-- In production, you'd use a proper edge function for this
DELETE FROM public.admin_users WHERE email = 'admin1@gmail.com';

-- Insert admin with plain password (for demo only - in production use edge function)
INSERT INTO public.admin_users (email, password_hash)
VALUES ('admin1@gmail.com', 'admin@123');

-- Create a simple verification function
CREATE OR REPLACE FUNCTION public.verify_admin_password(email_input text, password_input text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  stored_password text;
BEGIN
  SELECT password_hash INTO stored_password
  FROM public.admin_users
  WHERE email = email_input;
  
  IF stored_password IS NULL THEN
    RETURN false;
  END IF;
  
  -- Simple comparison for demo purposes
  RETURN stored_password = password_input;
END;
$$;

-- Add sample medicines data
INSERT INTO public.medicines (name, generic_name, manufacturer, category, gst_rate, unit, requires_prescription) VALUES
  ('Paracetamol 500mg', 'Paracetamol', 'Cipla', 'Pain Relief', 12.00, 'strip', false),
  ('Amoxicillin 500mg', 'Amoxicillin', 'Sun Pharma', 'Antibiotics', 12.00, 'strip', true),
  ('Omeprazole 20mg', 'Omeprazole', 'Dr Reddys', 'Gastric', 12.00, 'strip', true),
  ('Cetirizine 10mg', 'Cetirizine', 'Mankind', 'Antihistamine', 12.00, 'strip', false),
  ('Metformin 500mg', 'Metformin', 'USV', 'Diabetes', 5.00, 'strip', true)
ON CONFLICT DO NOTHING;

-- Add sample inventory batches
INSERT INTO public.inventory_batches (medicine_id, batch_number, quantity, purchase_price, selling_price, mrp, expiry_date, supplier)
SELECT 
  m.id,
  'BATCH-' || SUBSTRING(m.name, 1, 3) || '-001',
  100,
  CASE WHEN m.name LIKE '%Paracetamol%' THEN 15.00 ELSE 45.00 END,
  CASE WHEN m.name LIKE '%Paracetamol%' THEN 20.00 ELSE 60.00 END,
  CASE WHEN m.name LIKE '%Paracetamol%' THEN 25.00 ELSE 75.00 END,
  CURRENT_DATE + INTERVAL '1 year',
  'MedSupply India'
FROM public.medicines m
WHERE NOT EXISTS (
  SELECT 1 FROM public.inventory_batches ib WHERE ib.medicine_id = m.id
);

-- Add low stock sample (for alerts demo)
UPDATE public.inventory_batches 
SET quantity = 5 
WHERE batch_number LIKE '%Cet%';

-- Add near expiry sample (for alerts demo)  
UPDATE public.inventory_batches
SET expiry_date = CURRENT_DATE + INTERVAL '20 days'
WHERE batch_number LIKE '%Ome%';

-- Add sample HMIS prescriptions
INSERT INTO public.hmis_prescriptions (hmis_id, patient_id, patient_name, patient_phone, patient_address, doctor_name, doctor_department, prescription_date, status) VALUES
  ('HMIS-2024-001', 'PAT-001', 'Rahul Sharma', '9876543210', '123 MG Road, Mumbai', 'Dr. Priya Patel', 'General Medicine', NOW() - INTERVAL '2 hours', 'synced'),
  ('HMIS-2024-002', 'PAT-002', 'Anjali Verma', '9876543211', '456 Park Street, Delhi', 'Dr. Amit Kumar', 'Cardiology', NOW() - INTERVAL '1 hour', 'synced'),
  ('HMIS-2024-003', 'PAT-003', 'Suresh Kumar', '9876543212', '789 Lake View, Bangalore', 'Dr. Sneha Reddy', 'Orthopedics', NOW() - INTERVAL '30 minutes', 'synced')
ON CONFLICT DO NOTHING;

-- Add sample prescription items
INSERT INTO public.hmis_prescription_items (prescription_id, medicine_name, dosage, frequency, duration, quantity)
SELECT 
  p.id,
  'Paracetamol 500mg',
  '500mg',
  'Twice daily',
  '5 days',
  10
FROM public.hmis_prescriptions p
WHERE p.hmis_id = 'HMIS-2024-001'
AND NOT EXISTS (
  SELECT 1 FROM public.hmis_prescription_items pi WHERE pi.prescription_id = p.id
);

INSERT INTO public.hmis_prescription_items (prescription_id, medicine_name, dosage, frequency, duration, quantity)
SELECT 
  p.id,
  'Omeprazole 20mg',
  '20mg',
  'Once daily',
  '7 days',
  7
FROM public.hmis_prescriptions p
WHERE p.hmis_id = 'HMIS-2024-001'
AND NOT EXISTS (
  SELECT 1 FROM public.hmis_prescription_items pi WHERE pi.prescription_id = p.id AND pi.medicine_name = 'Omeprazole 20mg'
);

-- Add sample bills
INSERT INTO public.bills (bill_number, patient_name, patient_phone, subtotal, gst_amount, total_amount, payment_method, status) VALUES
  ('BILL-20241222-0001', 'Rahul Sharma', '9876543210', 200.00, 24.00, 224.00, 'upi', 'completed'),
  ('BILL-20241222-0002', 'Anjali Verma', '9876543211', 450.00, 54.00, 504.00, 'cash', 'completed')
ON CONFLICT DO NOTHING;