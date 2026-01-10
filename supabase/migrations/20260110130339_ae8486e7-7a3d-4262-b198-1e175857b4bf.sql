-- Create table to store user credentials (fingerprint/biometric data)
CREATE TABLE public.user_credentials (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL,
    credential_id TEXT NOT NULL UNIQUE,
    public_key TEXT NOT NULL,
    credential_type TEXT NOT NULL DEFAULT 'fingerprint',
    device_name TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    last_used_at TIMESTAMP WITH TIME ZONE
);

-- Enable Row Level Security
ALTER TABLE public.user_credentials ENABLE ROW LEVEL SECURITY;

-- Only admins can view all credentials
CREATE POLICY "Admins can view all credentials" 
ON public.user_credentials 
FOR SELECT 
USING (public.has_role(auth.uid(), 'admin'));

-- Users can view their own credentials
CREATE POLICY "Users can view their own credentials" 
ON public.user_credentials 
FOR SELECT 
USING (auth.uid() = user_id);

-- Only admins can insert credentials (for enrollment)
CREATE POLICY "Admins can insert credentials" 
ON public.user_credentials 
FOR INSERT 
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Only admins can delete credentials
CREATE POLICY "Admins can delete credentials" 
ON public.user_credentials 
FOR DELETE 
USING (public.has_role(auth.uid(), 'admin'));

-- Only admins can update credentials
CREATE POLICY "Admins can update credentials" 
ON public.user_credentials 
FOR UPDATE 
USING (public.has_role(auth.uid(), 'admin'));

-- Add index for faster lookups
CREATE INDEX idx_user_credentials_user_id ON public.user_credentials(user_id);
CREATE INDEX idx_user_credentials_credential_id ON public.user_credentials(credential_id);