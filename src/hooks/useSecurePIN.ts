import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

// Simple hash function for PIN (in production, use bcrypt on server)
const hashPIN = async (pin: string, salt: string): Promise<string> => {
  const encoder = new TextEncoder();
  const data = encoder.encode(pin + salt);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
};

// Generate a random salt
const generateSalt = (): string => {
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return Array.from(array).map(b => b.toString(16).padStart(2, '0')).join('');
};

export interface SecurePINCredential {
  id: string;
  user_id: string;
  pin_hash: string;
  salt: string;
  created_at: string;
  last_used_at: string | null;
  device_name: string | null;
}

export const useSecurePIN = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Register a new PIN for a user
  const registerPIN = useCallback(async (userId: string, pin: string, deviceName?: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);

    try {
      if (pin.length < 4 || pin.length > 8) {
        setError('PIN must be 4-8 digits');
        return false;
      }

      if (!/^\d+$/.test(pin)) {
        setError('PIN must contain only numbers');
        return false;
      }

      const salt = generateSalt();
      const pinHash = await hashPIN(pin, salt);

      // Store PIN credential in database
      const { error: dbError } = await supabase
        .from('user_credentials')
        .insert({
          user_id: userId,
          credential_id: `pin_${userId}_${Date.now()}`,
          public_key: pinHash,
          credential_type: 'secure_pin',
          device_name: deviceName || 'PIN Authentication',
        });

      if (dbError) {
        console.error('Database error:', dbError);
        setError('Failed to save PIN');
        return false;
      }

      // Store salt separately (in a real app, store this securely)
      const { error: saltError } = await supabase
        .from('user_credentials')
        .update({ credential_id: `pin_${userId}_${salt}` })
        .eq('user_id', userId)
        .eq('credential_type', 'secure_pin')
        .eq('public_key', pinHash);

      if (saltError) {
        console.error('Salt storage error:', saltError);
      }

      return true;
    } catch (err: any) {
      console.error('PIN registration error:', err);
      setError(err.message || 'Failed to register PIN');
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Authenticate with PIN
  const authenticateWithPIN = useCallback(async (email: string, pin: string): Promise<{ userId: string; email: string } | null> => {
    setIsLoading(true);
    setError(null);

    try {
      if (!/^\d+$/.test(pin)) {
        setError('Invalid PIN format');
        return null;
      }

      // Get user's profile by email
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('email', email)
        .maybeSingle();

      if (profileError || !profile) {
        setError('User not found');
        return null;
      }

      const userId = profile['roll number'] as string;

      // Get stored PIN credentials for this user
      const { data: credentials, error: credError } = await supabase
        .from('user_credentials')
        .select('*')
        .eq('user_id', userId)
        .eq('credential_type', 'secure_pin');

      if (credError || !credentials || credentials.length === 0) {
        setError('No PIN registered for this user');
        return null;
      }

      // Try to authenticate with each stored PIN
      for (const cred of credentials) {
        // Extract salt from credential_id (format: pin_userId_salt)
        const parts = cred.credential_id.split('_');
        const salt = parts.length >= 3 ? parts.slice(2).join('_') : '';
        
        if (!salt) continue;

        const hashedInput = await hashPIN(pin, salt);
        
        if (hashedInput === cred.public_key) {
          // Update last used timestamp
          await supabase
            .from('user_credentials')
            .update({ last_used_at: new Date().toISOString() })
            .eq('id', cred.id);

          return { userId, email };
        }
      }

      setError('Invalid PIN');
      return null;
    } catch (err: any) {
      console.error('PIN authentication error:', err);
      setError(err.message || 'Authentication failed');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Check if user has PIN registered
  const hasPINRegistered = useCallback(async (userId: string): Promise<boolean> => {
    try {
      const { data, error } = await supabase
        .from('user_credentials')
        .select('id')
        .eq('user_id', userId)
        .eq('credential_type', 'secure_pin')
        .limit(1);

      if (error) return false;
      return data && data.length > 0;
    } catch {
      return false;
    }
  }, []);

  // Delete a PIN credential
  const deletePIN = useCallback(async (credentialId: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);

    try {
      const { error: dbError } = await supabase
        .from('user_credentials')
        .delete()
        .eq('id', credentialId);

      if (dbError) {
        setError('Failed to delete PIN');
        return false;
      }

      return true;
    } catch (err: any) {
      setError(err.message || 'Failed to delete PIN');
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Get all PIN credentials for a user
  const getPINCredentials = useCallback(async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('user_credentials')
        .select('*')
        .eq('user_id', userId)
        .eq('credential_type', 'secure_pin');

      if (error) return [];
      return data || [];
    } catch {
      return [];
    }
  }, []);

  return {
    isLoading,
    error,
    registerPIN,
    authenticateWithPIN,
    hasPINRegistered,
    deletePIN,
    getPINCredentials,
  };
};
