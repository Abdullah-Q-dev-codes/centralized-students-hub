-- Fix PUBLIC_DATA_EXPOSURE: Restrict profiles table access
-- The profiles table exposes PII (emails, phone numbers, names) publicly

-- Step 1: Drop the overly permissive public SELECT policy
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON profiles;

-- Step 2: Create a restrictive policy that only allows:
-- - Users to view their own profile
-- - Admins to view all profiles
CREATE POLICY "Users can view own profile or admins can view all"
  ON profiles FOR SELECT TO authenticated
  USING (
    "roll number" = auth.uid() OR 
    has_role(auth.uid(), 'admin'::app_role)
  );

-- Step 3: Fix column names with spaces (bad practice, causes issues)
-- Rename "roll number" to user_id
ALTER TABLE profiles RENAME COLUMN "roll number" TO user_id;

-- Rename "phone number" to phone_number  
ALTER TABLE profiles RENAME COLUMN "phone number" TO phone_number;

-- Step 4: Update the INSERT policy to use the new column name
DROP POLICY IF EXISTS "Users can insert their own profile" ON profiles;
CREATE POLICY "Users can insert their own profile"
  ON profiles FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Step 5: Update the UPDATE policy to use the new column name
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Step 6: Update the SELECT policy to use the new column name
DROP POLICY IF EXISTS "Users can view own profile or admins can view all" ON profiles;
CREATE POLICY "Users can view own profile or admins can view all"
  ON profiles FOR SELECT TO authenticated
  USING (
    user_id = auth.uid() OR 
    has_role(auth.uid(), 'admin'::app_role)
  );

-- Step 7: Update the trigger function to use the new column name
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (
    user_id,
    full_name,
    email,
    phone_number,
    attendance
  )
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.email,
    NULL,
    0
  );

  RETURN NEW;
END;
$function$;