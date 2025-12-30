-- =============================================
-- HEALTETHER DEMO DATA - INDIAN REALISTIC DATA
-- Run this in Supabase SQL Editor after complete_setup.sql
-- =============================================

-- =============================================
-- 1. MEDICINES - Popular Indian Pharma Brands
-- =============================================
INSERT INTO public.medicines (name, generic_name, manufacturer, category, unit, hsn_code, gst_rate, requires_prescription, barcode) VALUES
-- Pain & Fever
('Dolo 650', 'Paracetamol 650mg', 'Micro Labs Ltd', 'Antipyretic', 'Strip', '30049099', 12.00, false, '8901234567001'),
('Crocin Advance', 'Paracetamol 500mg', 'GSK Pharmaceuticals', 'Antipyretic', 'Strip', '30049099', 12.00, false, '8901234567002'),
('Combiflam', 'Ibuprofen + Paracetamol', 'Sanofi India', 'Analgesic', 'Strip', '30049099', 12.00, false, '8901234567003'),
('Disprin', 'Aspirin 350mg', 'Reckitt Benckiser', 'Analgesic', 'Strip', '30049099', 12.00, false, '8901234567004'),
('Sumo', 'Nimesulide + Paracetamol', 'Alkem Laboratories', 'Analgesic', 'Strip', '30049099', 12.00, true, '8901234567005'),

-- Antibiotics
('Azithral 500', 'Azithromycin 500mg', 'Alembic Pharma', 'Antibiotic', 'Strip', '30042000', 12.00, true, '8901234567006'),
('Augmentin 625', 'Amoxicillin + Clavulanic Acid', 'GSK Pharmaceuticals', 'Antibiotic', 'Strip', '30042000', 12.00, true, '8901234567007'),
('Cifran 500', 'Ciprofloxacin 500mg', 'Sun Pharma', 'Antibiotic', 'Strip', '30042000', 12.00, true, '8901234567008'),
('Monocef 200', 'Cefixime 200mg', 'Aristo Pharma', 'Antibiotic', 'Strip', '30042000', 12.00, true, '8901234567009'),
('Taxim-O 200', 'Cefixime 200mg', 'Alkem Laboratories', 'Antibiotic', 'Strip', '30042000', 12.00, true, '8901234567010'),

-- Gastro
('Pan 40', 'Pantoprazole 40mg', 'Alkem Laboratories', 'Antacid', 'Strip', '30049099', 12.00, false, '8901234567011'),
('Omez 20', 'Omeprazole 20mg', 'Dr Reddy''s', 'Antacid', 'Strip', '30049099', 12.00, false, '8901234567012'),
('Digene', 'Antacid Gel', 'Abbott India', 'Antacid', 'Bottle', '30049099', 12.00, false, '8901234567013'),
('Gelusil MPS', 'Antacid + Simethicone', 'Pfizer', 'Antacid', 'Bottle', '30049099', 12.00, false, '8901234567014'),
('Rantac 150', 'Ranitidine 150mg', 'JB Chemicals', 'Antacid', 'Strip', '30049099', 12.00, false, '8901234567015'),

-- Diabetes
('Glycomet 500', 'Metformin 500mg', 'USV Pharma', 'Antidiabetic', 'Strip', '30049099', 12.00, true, '8901234567016'),
('Janumet 50/500', 'Sitagliptin + Metformin', 'MSD Pharma', 'Antidiabetic', 'Strip', '30049099', 12.00, true, '8901234567017'),
('Amaryl 1', 'Glimepiride 1mg', 'Sanofi India', 'Antidiabetic', 'Strip', '30049099', 12.00, true, '8901234567018'),
('Trajenta 5', 'Linagliptin 5mg', 'Boehringer Ingelheim', 'Antidiabetic', 'Strip', '30049099', 12.00, true, '8901234567019'),
('Galvus 50', 'Vildagliptin 50mg', 'Novartis', 'Antidiabetic', 'Strip', '30049099', 12.00, true, '8901234567020'),

-- Cardiac
('Ecosprin 75', 'Aspirin 75mg', 'USV Pharma', 'Cardiac', 'Strip', '30049099', 12.00, true, '8901234567021'),
('Telma 40', 'Telmisartan 40mg', 'Glenmark', 'Antihypertensive', 'Strip', '30049099', 12.00, true, '8901234567022'),
('Amlodac 5', 'Amlodipine 5mg', 'Zydus Cadila', 'Antihypertensive', 'Strip', '30049099', 12.00, true, '8901234567023'),
('Aten 50', 'Atenolol 50mg', 'Zydus Cadila', 'Beta Blocker', 'Strip', '30049099', 12.00, true, '8901234567024'),
('Concor 5', 'Bisoprolol 5mg', 'Merck India', 'Beta Blocker', 'Strip', '30049099', 12.00, true, '8901234567025'),

-- Vitamins & Supplements
('Supradyn', 'Multivitamin', 'Abbott India', 'Vitamin', 'Strip', '30049099', 12.00, false, '8901234567026'),
('Becosules', 'Vitamin B Complex', 'Pfizer', 'Vitamin', 'Capsule', '30049099', 12.00, false, '8901234567027'),
('Revital H', 'Multivitamin + Ginseng', 'Sun Pharma', 'Vitamin', 'Capsule', '30049099', 12.00, false, '8901234567028'),
('Shelcal 500', 'Calcium + Vitamin D3', 'Torrent Pharma', 'Calcium', 'Strip', '30049099', 12.00, false, '8901234567029'),
('Zincovit', 'Zinc + Multivitamin', 'Apex Labs', 'Vitamin', 'Strip', '30049099', 12.00, false, '8901234567030'),

-- Cough & Cold
('Benadryl', 'Diphenhydramine Syrup', 'Johnson & Johnson', 'Cough Syrup', 'Bottle', '30049099', 12.00, false, '8901234567031'),
('Chericof', 'Dextromethorphan Syrup', 'Sun Pharma', 'Cough Syrup', 'Bottle', '30049099', 12.00, false, '8901234567032'),
('Sinarest', 'Paracetamol + Phenylephrine', 'Centaur Pharma', 'Cold', 'Strip', '30049099', 12.00, false, '8901234567033'),
('Allegra 120', 'Fexofenadine 120mg', 'Sanofi India', 'Antihistamine', 'Strip', '30049099', 12.00, false, '8901234567034'),
('Cetrizine', 'Cetirizine 10mg', 'Cipla', 'Antihistamine', 'Strip', '30049099', 12.00, false, '8901234567035'),

-- Skin
('Betadine', 'Povidone Iodine', 'Win Medicare', 'Antiseptic', 'Bottle', '30049099', 12.00, false, '8901234567036'),
('Candid Cream', 'Clotrimazole 1%', 'Glenmark', 'Antifungal', 'Tube', '30049099', 12.00, false, '8901234567037'),
('Soframycin', 'Framycetin Cream', 'Sanofi India', 'Antibiotic Cream', 'Tube', '30049099', 12.00, false, '8901234567038'),
('Caladryl', 'Calamine Lotion', 'Piramal', 'Skin', 'Bottle', '30049099', 12.00, false, '8901234567039'),
('Lacto Calamine', 'Calamine + Zinc', 'Piramal', 'Skin', 'Bottle', '30049099', 12.00, false, '8901234567040'),

-- Eye/Ear
('Tears Plus', 'Hydroxypropyl Eye Drops', 'Alcon', 'Eye Care', 'Bottle', '30049099', 12.00, false, '8901234567041'),
('Moxigram Eye', 'Moxifloxacin Eye Drops', 'Cipla', 'Eye Care', 'Bottle', '30049099', 12.00, true, '8901234567042'),
('Otrivin', 'Xylometazoline Nasal', 'Novartis', 'Nasal', 'Bottle', '30049099', 12.00, false, '8901234567043'),

-- Injections (commonly stocked)
('Monocef Inj', 'Ceftriaxone 1g Injection', 'Aristo Pharma', 'Injection', 'Vial', '30042000', 12.00, true, '8901234567044'),
('Taxim Inj', 'Cefotaxime 1g Injection', 'Alkem', 'Injection', 'Vial', '30042000', 12.00, true, '8901234567045')

ON CONFLICT DO NOTHING;

-- =============================================
-- 2. INVENTORY BATCHES - Stock for all medicines
-- =============================================
INSERT INTO public.inventory_batches (medicine_id, batch_number, quantity, purchase_price, selling_price, mrp, manufacture_date, expiry_date, supplier)
SELECT 
    m.id,
    'BT' || LPAD((ROW_NUMBER() OVER())::TEXT, 6, '0'),
    FLOOR(RANDOM() * 200 + 50)::INT,  -- Random quantity 50-250
    CASE 
        WHEN m.category = 'Antibiotic' THEN ROUND((RANDOM() * 100 + 80)::NUMERIC, 2)
        WHEN m.category = 'Antidiabetic' THEN ROUND((RANDOM() * 150 + 100)::NUMERIC, 2)
        WHEN m.category IN ('Cardiac', 'Antihypertensive', 'Beta Blocker') THEN ROUND((RANDOM() * 80 + 60)::NUMERIC, 2)
        ELSE ROUND((RANDOM() * 50 + 20)::NUMERIC, 2)
    END as purchase_price,
    CASE 
        WHEN m.category = 'Antibiotic' THEN ROUND((RANDOM() * 120 + 100)::NUMERIC, 2)
        WHEN m.category = 'Antidiabetic' THEN ROUND((RANDOM() * 180 + 120)::NUMERIC, 2)
        WHEN m.category IN ('Cardiac', 'Antihypertensive', 'Beta Blocker') THEN ROUND((RANDOM() * 100 + 80)::NUMERIC, 2)
        ELSE ROUND((RANDOM() * 60 + 30)::NUMERIC, 2)
    END as selling_price,
    CASE 
        WHEN m.category = 'Antibiotic' THEN ROUND((RANDOM() * 150 + 120)::NUMERIC, 2)
        WHEN m.category = 'Antidiabetic' THEN ROUND((RANDOM() * 200 + 150)::NUMERIC, 2)
        WHEN m.category IN ('Cardiac', 'Antihypertensive', 'Beta Blocker') THEN ROUND((RANDOM() * 120 + 100)::NUMERIC, 2)
        ELSE ROUND((RANDOM() * 80 + 40)::NUMERIC, 2)
    END as mrp,
    CURRENT_DATE - INTERVAL '3 months',
    CURRENT_DATE + INTERVAL '18 months',
    CASE (FLOOR(RANDOM() * 4)::INT)
        WHEN 0 THEN 'Wellness Forever'
        WHEN 1 THEN 'Apollo Pharmacy'
        WHEN 2 THEN 'MedPlus'
        ELSE 'NetMeds'
    END
FROM public.medicines m
WHERE NOT EXISTS (
    SELECT 1 FROM public.inventory_batches ib WHERE ib.medicine_id = m.id
);

-- Add some batches expiring soon (for testing expiry alerts)
INSERT INTO public.inventory_batches (medicine_id, batch_number, quantity, purchase_price, selling_price, mrp, manufacture_date, expiry_date, supplier)
SELECT 
    m.id,
    'EXP' || LPAD((ROW_NUMBER() OVER())::TEXT, 5, '0'),
    FLOOR(RANDOM() * 20 + 5)::INT,
    25.00, 35.00, 45.00,
    CURRENT_DATE - INTERVAL '20 months',
    CURRENT_DATE + INTERVAL '15 days',  -- Expiring in 15 days!
    'Wellness Forever'
FROM public.medicines m
WHERE m.name IN ('Dolo 650', 'Crocin Advance', 'Pan 40', 'Cetrizine', 'Sinarest')
LIMIT 5;

-- =============================================
-- 3. PATIENTS - Indian Names & Details
-- =============================================
INSERT INTO public.patients (name, mobile, alternate_mobile, gender, age, email, address, city, state, pincode, abha_address, abha_number, blood_group, allergies, emergency_contact, emergency_phone) VALUES
-- Male Patients
('Rajesh Kumar Sharma', '9876543210', '9876543211', 'male', 45, 'rajesh.sharma@gmail.com', '42, MG Road, Andheri East', 'Mumbai', 'Maharashtra', '400069', 'rajesh.sharma@abdm', '91-1234-5678-9012', 'B+', 'Penicillin', 'Sunita Sharma (Wife)', '9876543212'),
('Amit Patel', '9123456780', NULL, 'male', 32, 'amit.patel@yahoo.com', '15, Satellite Road', 'Ahmedabad', 'Gujarat', '380015', 'amit.patel@abdm', '91-2345-6789-0123', 'O+', NULL, 'Meera Patel (Mother)', '9123456781'),
('Suresh Reddy', '9988776655', '9988776656', 'male', 58, 'suresh.reddy@outlook.com', '78, Banjara Hills', 'Hyderabad', 'Telangana', '500034', 'suresh.reddy@abdm', '91-3456-7890-1234', 'A+', 'Sulfa drugs', 'Lakshmi Reddy (Wife)', '9988776657'),
('Vikram Singh', '9012345678', NULL, 'male', 28, 'vikram.singh@gmail.com', '23, Sector 18', 'Noida', 'Uttar Pradesh', '201301', NULL, NULL, 'AB+', NULL, 'Priya Singh (Sister)', '9012345679'),
('Mohammed Irfan', '9876123450', '9876123451', 'male', 52, 'irfan.m@gmail.com', '56, Fraser Town', 'Bengaluru', 'Karnataka', '560005', 'mohammed.irfan@abdm', '91-4567-8901-2345', 'B-', 'Aspirin', 'Fatima (Wife)', '9876123452'),
('Arjun Nair', '9445566778', NULL, 'male', 35, 'arjun.nair@gmail.com', '12, Boat Club Road', 'Chennai', 'Tamil Nadu', '600028', NULL, NULL, 'O-', NULL, 'Divya Nair (Wife)', '9445566779'),
('Sandeep Verma', '9665544332', '9665544333', 'male', 41, 'sandeep.verma@hotmail.com', '89, Civil Lines', 'Jaipur', 'Rajasthan', '302006', 'sandeep.verma@abdm', '91-5678-9012-3456', 'A-', NULL, 'Kavita Verma (Wife)', '9665544334'),
('Prakash Joshi', '9334455667', NULL, 'male', 65, 'prakash.joshi@gmail.com', '34, Kothrud', 'Pune', 'Maharashtra', '411038', 'prakash.joshi@abdm', '91-6789-0123-4567', 'B+', 'Ibuprofen', 'Rahul Joshi (Son)', '9334455668'),

-- Female Patients
('Priya Gupta', '9887766554', NULL, 'female', 29, 'priya.gupta@gmail.com', '67, Lajpat Nagar', 'New Delhi', 'Delhi', '110024', 'priya.gupta@abdm', '91-7890-1234-5678', 'A+', NULL, 'Rohit Gupta (Husband)', '9887766555'),
('Anita Deshmukh', '9776655443', '9776655444', 'female', 48, 'anita.deshmukh@yahoo.com', '45, Model Colony', 'Pune', 'Maharashtra', '411016', NULL, NULL, 'O+', 'Dust allergy', 'Vijay Deshmukh (Husband)', '9776655445'),
('Lakshmi Iyer', '9556677889', NULL, 'female', 55, 'lakshmi.iyer@gmail.com', '23, Mylapore', 'Chennai', 'Tamil Nadu', '600004', 'lakshmi.iyer@abdm', '91-8901-2345-6789', 'AB+', NULL, 'Ramesh Iyer (Husband)', '9556677890'),
('Kavitha Menon', '9223344556', NULL, 'female', 38, 'kavitha.menon@outlook.com', '78, Marine Drive', 'Kochi', 'Kerala', '682031', NULL, NULL, 'B+', 'Shellfish', 'Suresh Menon (Husband)', '9223344557'),
('Sunita Agarwal', '9112233445', '9112233446', 'female', 62, 'sunita.agarwal@gmail.com', '12, Camac Street', 'Kolkata', 'West Bengal', '700017', 'sunita.agarwal@abdm', '91-9012-3456-7890', 'A-', 'Latex', 'Anil Agarwal (Husband)', '9112233447'),
('Deepa Krishnan', '9001122334', NULL, 'female', 33, 'deepa.k@gmail.com', '56, Indiranagar', 'Bengaluru', 'Karnataka', '560038', NULL, NULL, 'O+', NULL, 'Ravi Krishnan (Husband)', '9001122335'),
('Meenakshi Pillai', '9889900112', NULL, 'female', 42, 'meenakshi.p@yahoo.com', '34, Thiruvananthapuram', 'Thiruvananthapuram', 'Kerala', '695001', 'meenakshi.pillai@abdm', '91-0123-4567-8901', 'B-', NULL, 'Anand Pillai (Husband)', '9889900113'),
('Rashida Begum', '9778899001', '9778899002', 'female', 50, 'rashida.b@gmail.com', '89, Old City', 'Lucknow', 'Uttar Pradesh', '226001', NULL, NULL, 'AB-', 'Penicillin', 'Ahmed Khan (Son)', '9778899003'),

-- Children/Youth
('Aarav Mehta', '9667788990', NULL, 'male', 8, NULL, '45, Versova', 'Mumbai', 'Maharashtra', '400061', NULL, NULL, 'O+', 'Peanuts', 'Pooja Mehta (Mother)', '9667788991'),
('Diya Chatterjee', '9556677880', NULL, 'female', 12, NULL, '23, Salt Lake', 'Kolkata', 'West Bengal', '700091', NULL, NULL, 'A+', NULL, 'Arnab Chatterjee (Father)', '9556677881'),
('Rohan Malhotra', '9445566770', NULL, 'male', 22, 'rohan.m@gmail.com', '67, Rajouri Garden', 'New Delhi', 'Delhi', '110027', 'rohan.malhotra@abdm', '91-1234-9876-5432', 'B+', NULL, 'Neeta Malhotra (Mother)', '9445566771')

ON CONFLICT DO NOTHING;

-- =============================================
-- 4. VENDORS - Indian Pharma Distributors
-- =============================================
INSERT INTO public.vendors (name, contact_person, email, phone, alternate_phone, address, city, state, pincode, gstin, pan_number, bank_name, bank_account, bank_ifsc, payment_terms, credit_limit, is_active, notes) VALUES
('MedPlus Distributors Pvt Ltd', 'Rajiv Khanna', 'orders@medplusdist.com', '9876543100', '9876543101', '45, Industrial Area, Phase 2', 'Mumbai', 'Maharashtra', '400093', '27AABCM1234A1ZX', 'AABCM1234A', 'HDFC Bank', '50200012345678', 'HDFC0001234', 'Net 30', 500000.00, true, 'Primary distributor for South Mumbai region'),
('Apollo Pharma Wholesale', 'Suresh Kumar', 'wholesale@apollopharma.in', '9123456700', '9123456701', '78, Pharmaceutical Hub', 'Chennai', 'Tamil Nadu', '600032', '33AABCA5678B2ZY', 'AABCA5678B', 'ICICI Bank', '123456789012', 'ICIC0001234', 'Net 45', 750000.00, true, 'Authorized distributor for Apollo branded products'),
('Wellness Forever Supply Chain', 'Amit Desai', 'supply@wellnessforever.com', '9988776600', '9988776601', '23, Logistics Park', 'Pune', 'Maharashtra', '411057', '27AABCW9012C3ZZ', 'AABCW9012C', 'Axis Bank', '917020012345678', 'UTIB0001234', 'Net 30', 300000.00, true, 'Fast delivery across Maharashtra'),
('NetMeds Distribution', 'Priya Sharma', 'vendors@netmeds.in', '9012345600', '9012345601', '56, IT Park Road', 'Bengaluru', 'Karnataka', '560100', '29AABCN3456D4ZA', 'AABCN3456D', 'SBI', '12345678901234', 'SBIN0001234', 'Net 15', 200000.00, true, 'Quick delivery for urgent orders'),
('Zydus Healthcare Distributors', 'Mohammed Ali', 'orders@zydusdist.com', '9876123400', '9876123401', '89, Pharma Zone', 'Ahmedabad', 'Gujarat', '382210', '24AABCZ7890E5ZB', 'AABCZ7890E', 'Kotak Bank', '9876543210123456', 'KKBK0001234', 'Net 60', 1000000.00, true, 'Exclusive Zydus products distributor'),
('Sun Pharma Direct', 'Ravi Teja', 'direct@sunpharma.com', '9445566700', '9445566701', '34, Bio Park', 'Hyderabad', 'Telangana', '500081', '36AABCS1234F6ZC', 'AABCS1234F', 'Bank of Baroda', '11223344556677', 'BARB0HYDCEN', 'Net 30', 600000.00, true, 'Sun Pharma authorized stockist'),
('Cipla Medical Supplies', 'Anjali Verma', 'supplies@ciplamedical.in', '9665544300', '9665544301', '12, Medicine Hub', 'Delhi', 'Delhi', '110020', '07AABCC5678G7ZD', 'AABCC5678G', 'Punjab National Bank', '1234000012345678', 'PUNB0123400', 'Net 45', 450000.00, true, 'Cipla exclusive products'),
('Glenmark Pharma Wholesale', 'Deepak Jain', 'wholesale@glenmarkpharma.com', '9334455600', NULL, '67, Pharma City', 'Indore', 'Madhya Pradesh', '452001', '23AABCG9012H8ZE', 'AABCG9012H', 'Union Bank', '510101012345678', 'UBIN0531011', 'Net 30', 350000.00, true, 'Glenmark dermatology products specialist')

ON CONFLICT DO NOTHING;

-- =============================================
-- 5. SAMPLE BILLS - Recent transactions
-- =============================================
-- Delete existing demo bills first to avoid duplicates
DELETE FROM public.bills WHERE bill_number LIKE 'HT-%';

-- Create sample completed bills with unique bill numbers
INSERT INTO public.bills (bill_number, patient_name, patient_phone, patient_address, subtotal, gst_amount, discount_amount, total_amount, payment_method, status, created_at)
SELECT 
    'HT-' || TO_CHAR(CURRENT_DATE - (n || ' days')::INTERVAL, 'YYYYMMDD') || '-' || LPAD((n * 100 + FLOOR(RANDOM() * 99)::INT)::TEXT, 4, '0'),
    p.name,
    p.mobile,
    p.address || ', ' || p.city,
    ROUND((RANDOM() * 500 + 100)::NUMERIC, 2) as subtotal,
    ROUND((RANDOM() * 60 + 12)::NUMERIC, 2) as gst,
    ROUND((RANDOM() * 20)::NUMERIC, 2) as discount,
    ROUND((RANDOM() * 600 + 100)::NUMERIC, 2) as total,
    (ARRAY['cash', 'card', 'upi'])[FLOOR(RANDOM() * 3 + 1)::INT]::payment_method,
    'completed'::billing_status,
    CURRENT_TIMESTAMP - (n || ' days')::INTERVAL + (RANDOM() * INTERVAL '8 hours')
FROM generate_series(1, 15) n
CROSS JOIN (SELECT * FROM public.patients ORDER BY RANDOM() LIMIT 1) p;

-- =============================================
-- 6. STAFF USERS - Demo Staff
-- =============================================
-- Add demo staff user (password: staff@123)
INSERT INTO public.staff_users (name, email, phone, password_hash, role, is_active, permissions) 
VALUES (
    'Rahul Pharmacist',
    'staff@healtether.com',
    '9876500001',
    crypt('staff@123', gen_salt('bf')),
    'staff',
    true,
    '{"inventory": true, "billing": true, "reports": false, "vendors": false}'::jsonb
)
ON CONFLICT (email) DO UPDATE SET
    password_hash = crypt('staff@123', gen_salt('bf')),
    is_active = true;

-- =============================================
-- VERIFICATION QUERIES
-- =============================================
-- Check counts
SELECT 'Medicines' as table_name, COUNT(*) as count FROM medicines
UNION ALL
SELECT 'Inventory Batches', COUNT(*) FROM inventory_batches
UNION ALL
SELECT 'Patients', COUNT(*) FROM patients
UNION ALL
SELECT 'Vendors', COUNT(*) FROM vendors
UNION ALL
SELECT 'Bills', COUNT(*) FROM bills
UNION ALL
SELECT 'Staff Users', COUNT(*) FROM staff_users
UNION ALL
SELECT 'Admin Users', COUNT(*) FROM admin_users;

-- =============================================
-- DEMO DATA LOADED SUCCESSFULLY!
-- =============================================
-- 
-- Summary:
-- • 45 Medicines (popular Indian brands)
-- • 45+ Inventory Batches (with stock)
-- • 20 Patients (Indian names, addresses)
-- • 8 Vendors (pharma distributors)
-- • 15 Sample Bills
-- • 1 Staff User
-- • 1 Admin User (Full Access)
--
-- Login Credentials:
-- Admin: admin@healtether.com / admin123 (FULL ACCESS)
-- Staff: staff@healtether.com / staff@123 (Limited Access)
-- =============================================
