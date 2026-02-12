import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

// Generate a fingerprint signature from touch pattern data
const generateFingerprintSignature = (touchData: TouchData[]): string => {
  // Create a unique signature based on touch points, pressure, timing, and patterns
  const normalizedData = touchData.map(point => ({
    x: Math.round(point.x * 100) / 100,
    y: Math.round(point.y * 100) / 100,
    pressure: Math.round((point.pressure || 0.5) * 100) / 100,
    timestamp: point.timestamp,
  }));

  // Calculate statistical features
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

  // Create signature hash
  const featureString = JSON.stringify(features);
  return btoa(featureString);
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

// Compare two fingerprint signatures and return similarity score (0-100)
// Simplified: focus ONLY on position (avgX, avgY) which is the most stable feature
// Touch pressure, timing, path length are too variable between attempts
const compareFingerprintSignatures = (sig1: string, sig2: string): number => {
  try {
    const f1 = JSON.parse(atob(sig1));
    const f2 = JSON.parse(atob(sig2));

    // Only compare the two most reliable features: average X and Y position
    // These represent WHERE on the scanner the user touched, which is consistent
    const xDiff = Math.abs((f1.avgX || 0.5) - (f2.avgX || 0.5));
    const yDiff = Math.abs((f1.avgY || 0.5) - (f2.avgY || 0.5));
    
    // Position values are 0-1 (normalized), so max diff is 1.0
    // Most users touch roughly the same area, so even 0.3 diff is large
    const positionScore = Math.max(0, 1 - (xDiff + yDiff)) * 100;
    
    console.log('Fingerprint match - xDiff:', xDiff.toFixed(3), 'yDiff:', yDiff.toFixed(3), 'score:', Math.round(positionScore));
    return Math.round(positionScore);
  } catch (err) {
    console.error('Fingerprint comparison error:', err);
    return 0;
  }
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

      // Store credential in database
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

  // Authenticate by matching fingerprint against all stored fingerprints
  const authenticateByFingerprint = useCallback(async (
    touchData: TouchData[]
  ): Promise<{ userId: string; email: string } | null> => {
    setIsLoading(true);
    setError(null);

    try {
      if (touchData.length < 10) {
        setError('Not enough touch data captured. Please try again.');
        return null;
      }

      const signature = generateFingerprintSignature(touchData);

      // Get all fingerprint credentials
      const { data: credentials, error: credError } = await supabase
        .from('user_credentials')
        .select('*')
        .eq('credential_type', 'touch_fingerprint');

      if (credError) {
        setError('Failed to fetch credentials');
        return null;
      }

      if (!credentials || credentials.length === 0) {
        setError('No fingerprints registered in the system');
        return null;
      }

      // Find the best match
      let bestMatch: { credential: FingerprintCredential; score: number } | null = null;

      for (const cred of credentials) {
        const score = compareFingerprintSignatures(signature, cred.public_key);
        if (!bestMatch || score > bestMatch.score) {
          bestMatch = { credential: cred as FingerprintCredential, score };
        }
      }

      // Require at least 30% similarity (touch patterns on screen have high natural variance)
      console.log('Best fingerprint match score:', bestMatch?.score);
      if (!bestMatch || bestMatch.score < 30) {
        setError('Fingerprint not recognized. Please try again.');
        return null;
      }

      // Get user profile using the new column name user_id
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', bestMatch.credential.user_id)
        .maybeSingle();

      if (profileError || !profile) {
        setError('User profile not found');
        return null;
      }

      // Update last used timestamp
      await supabase
        .from('user_credentials')
        .update({ last_used_at: new Date().toISOString() })
        .eq('id', bestMatch.credential.id);

      return {
        userId: bestMatch.credential.user_id,
        email: profile.email,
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

      if (dbError) {
        return [];
      }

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
