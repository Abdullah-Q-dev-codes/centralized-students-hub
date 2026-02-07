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
// Uses a more tolerant comparison for touch patterns which have natural variance
const compareFingerprintSignatures = (sig1: string, sig2: string): number => {
  try {
    const features1 = JSON.parse(atob(sig1));
    const features2 = JSON.parse(atob(sig2));

    // More tolerant thresholds for each feature
    // Touch patterns naturally vary, so we use percentage-based tolerance
    const tolerances = {
      pointCount: 0.5, // Allow 50% variance in point count
      avgX: 0.3,       // Allow 30% position variance
      avgY: 0.3,       // Allow 30% position variance  
      avgPressure: 0.4, // Allow 40% pressure variance (very variable)
      xVariance: 0.5,  // Allow 50% variance in spread
      yVariance: 0.5,  // Allow 50% variance in spread
      pathLength: 0.5, // Allow 50% path length variance
      duration: 0.6,   // Allow 60% timing variance (most variable)
    };

    // Weight features by reliability (position is most reliable)
    const weights = {
      avgX: 0.25,
      avgY: 0.25,
      avgPressure: 0.15,
      pointCount: 0.1,
      xVariance: 0.08,
      yVariance: 0.08,
      pathLength: 0.05,
      duration: 0.04,
    };

    let totalSimilarity = 0;
    let totalWeight = 0;

    for (const [key, weight] of Object.entries(weights)) {
      const val1 = features1[key] || 0;
      const val2 = features2[key] || 0;
      const tolerance = tolerances[key as keyof typeof tolerances] || 0.5;
      
      // Calculate difference relative to the average of both values
      const avgVal = (Math.abs(val1) + Math.abs(val2)) / 2 || 1;
      const diff = Math.abs(val1 - val2) / avgVal;
      
      // Apply tolerance - if within tolerance, score highly
      // Beyond tolerance, score drops smoothly
      const similarity = Math.max(0, 1 - (diff / (tolerance * 2)));
      
      totalSimilarity += similarity * weight;
      totalWeight += weight;
    }

    // Scale to 0-100 and boost score slightly (touch patterns need leniency)
    const rawScore = (totalSimilarity / totalWeight) * 100;
    // Apply a curve that boosts mid-range scores
    const boostedScore = Math.min(100, rawScore * 1.2);
    
    console.log('Fingerprint comparison score:', Math.round(boostedScore), 'raw:', Math.round(rawScore));
    return Math.round(boostedScore);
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

      // Require at least 45% similarity for authentication (touch patterns have high variance)
      console.log('Best fingerprint match score:', bestMatch?.score);
      if (!bestMatch || bestMatch.score < 45) {
        setError(`Fingerprint not recognized (score: ${bestMatch?.score || 0}%). Please try again.`);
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
