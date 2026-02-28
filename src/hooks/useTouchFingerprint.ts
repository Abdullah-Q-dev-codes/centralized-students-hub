import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

// Generate a fingerprint signature from touch pattern data
const generateFingerprintSignature = (touchData: TouchData[]): string => {
  const normalizedData = touchData.map(point => ({
    x: Math.round(point.x * 100) / 100,
    y: Math.round(point.y * 100) / 100,
    pressure: Math.round((point.pressure || 0.5) * 100) / 100,
    timestamp: point.timestamp,
  }));

  const xPoints = normalizedData.map(p => p.x);
  const yPoints = normalizedData.map(p => p.y);
  const pressures = normalizedData.map(p => p.pressure);
  
  const features = {
    pointCount: normalizedData.length,
    avgX: xPoints.reduce((a, b) => a + b, 0) / xPoints.length,
    avgY: yPoints.reduce((a, b) => a + b, 0) / yPoints.length,
    avgPressure: pressures.reduce((a, b) => a + b, 0) / pressures.length,
    xVariance: calculateVariance(xPoints),
    yVariance: calculateVariance(yPoints),
    pathLength: calculatePathLength(normalizedData),
    duration: normalizedData.length > 0 
      ? normalizedData[normalizedData.length - 1].timestamp - normalizedData[0].timestamp 
      : 0,
  };

  return btoa(JSON.stringify(features));
};

const calculateVariance = (values: number[]): number => {
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  return values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
};

const calculatePathLength = (points: { x: number; y: number }[]): number => {
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    const dx = points[i].x - points[i - 1].x;
    const dy = points[i].y - points[i - 1].y;
    length += Math.sqrt(dx * dx + dy * dy);
  }
  return length;
};

export interface TouchData {
  x: number;
  y: number;
  pressure?: number;
  timestamp: number;
}

export interface FingerprintCredential {
  id: string;
  user_id: string;
  credential_id: string;
  public_key: string;
  device_name: string | null;
  created_at: string;
  last_used_at: string | null;
}

export const useTouchFingerprint = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Register a new fingerprint for a user
  const registerFingerprint = useCallback(async (
    userId: string,
    touchData: TouchData[],
    deviceName?: string
  ): Promise<boolean> => {
    setIsLoading(true);
    setError(null);

    try {
      if (touchData.length < 10) {
        setError('Not enough touch data captured. Please try again.');
        return false;
      }

      const signature = generateFingerprintSignature(touchData);
      const credentialId = crypto.randomUUID();

      const { error: dbError } = await supabase
        .from('user_credentials')
        .insert({
          user_id: userId,
          credential_id: credentialId,
          public_key: signature,
          credential_type: 'touch_fingerprint',
          device_name: deviceName || 'Touch Screen Device',
        });

      if (dbError) {
        console.error('Database error:', dbError);
        setError('Failed to save fingerprint. Please try again.');
        return false;
      }

      return true;
    } catch (err: any) {
      console.error('Registration error:', err);
      setError(err.message || 'Failed to register fingerprint');
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Authenticate via edge function that handles everything server-side
  const authenticateByFingerprint = useCallback(async (
    touchData: TouchData[],
    email: string
  ): Promise<{ userId: string; email: string } | null> => {
    setIsLoading(true);
    setError(null);

    try {
      if (touchData.length < 10) {
        setError('Not enough touch data captured. Please try again.');
        return null;
      }

      if (!email) {
        setError('Please enter your email first.');
        return null;
      }

      const signature = generateFingerprintSignature(touchData);

      const { data, error: fnError } = await supabase.functions.invoke('fingerprint-login', {
        body: { signature, email },
      });

      if (fnError || !data || data.error) {
        const msg = data?.error || fnError?.message || 'Fingerprint not recognized';
        console.error('Fingerprint auth error:', msg);
        setError(msg);
        return null;
      }

      // Use the token_hash to verify OTP and create a real session
      const { data: authData, error: authError } = await supabase.auth.verifyOtp({
        token_hash: data.token_hash,
        type: 'magiclink',
      });

      if (authError || !authData.session) {
        console.error('OTP verification error:', authError);
        setError('Failed to create login session. Please try again.');
        return null;
      }

      return {
        userId: authData.session.user.id,
        email: data.email,
      };
    } catch (err: any) {
      console.error('Authentication error:', err);
      setError(err.message || 'Authentication failed');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Get all fingerprints for a user
  const getUserFingerprints = useCallback(async (userId: string): Promise<FingerprintCredential[]> => {
    try {
      const { data, error: dbError } = await supabase
        .from('user_credentials')
        .select('*')
        .eq('user_id', userId)
        .eq('credential_type', 'touch_fingerprint');

      if (dbError) return [];
      return (data || []) as FingerprintCredential[];
    } catch {
      return [];
    }
  }, []);

  // Delete a fingerprint
  const deleteFingerprint = useCallback(async (credentialId: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);

    try {
      const { error: dbError } = await supabase
        .from('user_credentials')
        .delete()
        .eq('id', credentialId);

      if (dbError) {
        setError('Failed to delete fingerprint');
        return false;
      }
      return true;
    } catch (err: any) {
      setError(err.message || 'Failed to delete fingerprint');
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    isLoading,
    error,
    registerFingerprint,
    authenticateByFingerprint,
    getUserFingerprints,
    deleteFingerprint,
  };
};