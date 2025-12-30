-- Create user_levels table for gamification
CREATE TABLE public.user_levels (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  level INTEGER NOT NULL DEFAULT 1,
  xp INTEGER NOT NULL DEFAULT 0,
  achievements JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.user_levels ENABLE ROW LEVEL SECURITY;

-- Users can view their own level data
CREATE POLICY "Users can view their own level data"
ON public.user_levels
FOR SELECT
USING (auth.uid() = user_id);

-- Users can update their own level data
CREATE POLICY "Users can update their own level data"
ON public.user_levels
FOR UPDATE
USING (auth.uid() = user_id);

-- Users can insert their own level data
CREATE POLICY "Users can insert their own level data"
ON public.user_levels
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Create admin_users table
CREATE TABLE public.admin_users (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS for admin_users (only admins can read)
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to check admin status
CREATE POLICY "Users can check admin status"
ON public.admin_users
FOR SELECT
TO authenticated
USING (true);

-- Create function to verify admin password
CREATE OR REPLACE FUNCTION public.verify_admin_password(email_input TEXT, password_input TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  stored_hash TEXT;
BEGIN
  SELECT password_hash INTO stored_hash FROM admin_users WHERE email = email_input;
  IF stored_hash IS NULL THEN
    RETURN FALSE;
  END IF;
  RETURN stored_hash = crypt(password_input, stored_hash);
END;
$$;

-- Create trigger for updating timestamps on user_levels
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_user_levels_updated_at
BEFORE UPDATE ON public.user_levels
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to auto-create user level on signup
CREATE OR REPLACE FUNCTION public.handle_new_user_level()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_levels (user_id, level, xp, achievements)
  VALUES (NEW.id, 1, 0, '[]'::jsonb);
  RETURN NEW;
END;
$$;

-- Trigger to create user level on auth user creation
CREATE TRIGGER on_auth_user_created_level
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user_level();