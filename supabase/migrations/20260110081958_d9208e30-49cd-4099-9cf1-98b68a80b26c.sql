-- Fix the trigger function to work with the current profiles table
-- The attendance column is an IDENTITY column, so we don't set it

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (
    "roll number",
    full_name,
    email,
    "phone number"
  )
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.email,
    NULL
  );

  RETURN NEW;
END;
$$;