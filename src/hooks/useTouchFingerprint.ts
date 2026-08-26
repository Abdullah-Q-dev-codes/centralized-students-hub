import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

const DEVICE_TOKEN_KEY = 'edutrack_device_token';

const getOrCreateDeviceToken = (): string => {
  let token = localStorage.getItem(DEVICE_TOKEN_KEY);
  if (!token) {
    token = crypto.randomUUID() + '-' + Date.now().toString(36);
    localStorage.setItem(DEVICE_TOKEN_KEY, token);
  }
  return token;
};

const buildTouchTemplate = (touchData: TouchData[]) => {
  if (touchData.length < 20) return null;

  const points = touchData.map((point) => ({
    x: Math.min(1, Math.max(0, point.x)),
    y: Math.min(1, Math.max(0, point.y)),
    pressure: Math.min(1, Math.max(0, point.pressure || 0.5)),
    timestamp: point.timestamp,
  }));
  const firstPoint = points[0];
  const lastPoint = points[points.length - 1];
  if (!firstPoint || !lastPoint) return null;

  const centroidX = points.reduce((sum, point) => sum + point.x, 0) / points.length;
  const centroidY = points.reduce((sum, point) => sum + point.y, 0) / points.length;
  const pathLength = points.slice(1).reduce((sum, point, index) => {
    const previous = points[index];
    return sum + Math.hypot(point.x - previous.x, point.y - previous.y);
  }, 0);
  const displacement = Math.hypot(lastPoint.x - firstPoint.x, lastPoint.y - firstPoint.y);

  return {
    version: 2 as const,
    pointCount: points.length,
    centroidX,
    centroidY,
    spreadX: Math.sqrt(points.reduce((sum, point) => sum + (point.x - centroidX) ** 2, 0) / points.length),
    spreadY: Math.sqrt(points.reduce((sum, point) => sum + (point.y - centroidY) ** 2, 0) / points.length),
    averagePressure: points.reduce((sum, point) => sum + point.pressure, 0) / points.length,
    pathLength,
    directness: pathLength > 0 ? displacement / pathLength : 0,
    durationMs: Math.max(0, lastPoint.timestamp - firstPoint.timestamp),
  };
};

const encodeFingerprintProfile = (scans: TouchData[][]): string | null => {
  const templates = scans.map(buildTouchTemplate);
  if (templates.some((template) => template === null)) return null;
  return btoa(JSON.stringify({ version: 2, templates }));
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

interface FingerprintAuthResult {
  userId: string;
  email: string;
  role: 'admin' | 'teacher' | 'student' | null;
}

export const useTouchFingerprint = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const registerFingerprint = useCallback(async (
    userId: string,
    scans: TouchData[][],
    deviceName?: string
  ): Promise<boolean> => {
    setIsLoading(true);
    setError(null);

    try {
      if (scans.length !== 3) {
        setError('Three complete scans are required. Please register again.');
        return false;
      }

      const signature = encodeFingerprintProfile(scans);
      if (!signature) {
        setError('One or more scans were incomplete. Please register again.');
        return false;
      }
      const credentialId = crypto.randomUUID();
      const deviceToken = getOrCreateDeviceToken();

      const { error: dbError } = await supabase
        .from('user_credentials')
        .insert({
          user_id: userId,
          credential_id: credentialId,
          public_key: signature,
          credential_type: 'touch_fingerprint',
          device_name: deviceName || 'Touch Screen Device',
          device_token: deviceToken,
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

  const authenticateByFingerprint = useCallback(async (
    touchData: TouchData[],
    email: string
  ): Promise<FingerprintAuthResult | null> => {
    setIsLoading(true);
    setError(null);

    try {
      const template = buildTouchTemplate(touchData);
      if (!template) {
        setError('Not enough touch data captured. Please try again.');
        return null;
      }

      if (!email) {
        setError('Please enter your email first.');
        return null;
      }

      const deviceToken = localStorage.getItem(DEVICE_TOKEN_KEY);

      if (!deviceToken) {
        setError('No fingerprint registered on this device. Please register first.');
        return null;
      }

      const { data, error: fnError } = await supabase.functions.invoke('fingerprint-login', {
        body: { template, email: email.trim().toLowerCase(), device_token: deviceToken },
      });

      if (fnError || !data || data.error) {
        const msg = data?.error || fnError?.message || 'Fingerprint not recognized';
        console.error('Fingerprint auth error:', msg);
        setError(msg);
        return null;
      }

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
        role: data.role ?? null,
      };
    } catch (err: any) {
      console.error('Authentication error:', err);
      setError(err.message || 'Authentication failed');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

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
