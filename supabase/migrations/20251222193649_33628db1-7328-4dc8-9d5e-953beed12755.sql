-- First, drop and recreate the verify_admin_password function to use bcrypt properly
CREATE OR REPLACE FUNCTION public.verify_admin_password(email_input text, password_input text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  stored_hash text;
BEGIN
  SELECT password_hash INTO stored_hash
  FROM public.admin_users
  WHERE email = email_input;
  
  IF stored_hash IS NULL THEN
    RETURN false;
  END IF;
  
  -- Use pgcrypto's crypt function to verify bcrypt passwords
  RETURN stored_hash = crypt(password_input, stored_hash);
END;
$$;

-- Insert the admin user with bcrypt hashed password
-- Password: admin@123
INSERT INTO public.admin_users (email, password_hash)
VALUES ('admin1@gmail.com', crypt('admin@123', gen_salt('bf')))
ON CONFLICT (email) DO UPDATE SET password_hash = crypt('admin@123', gen_salt('bf'));