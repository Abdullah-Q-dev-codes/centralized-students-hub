import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

// Helper to convert ArrayBuffer to base64
const bufferToBase64 = (buffer: ArrayBuffer): string => {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
};

// Helper to convert base64 to ArrayBuffer
const base64ToBuffer = (base64: string): ArrayBuffer => {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
};

// Generate a random challenge
const generateChallenge = (): ArrayBuffer => {
  const challenge = new Uint8Array(32);
  crypto.getRandomValues(challenge);
  return challenge.buffer as ArrayBuffer;
};

export const useWebAuthn = () => {
  const [isSupported, setIsSupported] = useState(() => {
    return !!window.PublicKeyCredential;
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Check if WebAuthn is available
  const checkSupport = async (): Promise<boolean> => {
    if (!window.PublicKeyCredential) {
      setIsSupported(false);
      return false;
    }

    try {
      const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
      setIsSupported(available);
      return available;
    } catch {
      setIsSupported(false);
      return false;
    }
  };

  // Register a new fingerprint credential for a user
  const registerCredential = async (userId: string, userName: string, userEmail: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);

    try {
      const supported = await checkSupport();
      if (!supported) {
        setError('Fingerprint authentication is not supported on this device');
        return false;
      }

      const challenge = generateChallenge();

      const publicKeyCredentialCreationOptions: PublicKeyCredentialCreationOptions = {
        challenge: challenge,
        rp: {
          name: 'Student Management System',
          id: window.location.hostname,
        },
        user: {
          id: new TextEncoder().encode(userId),
          name: userEmail,
          displayName: userName,
        },
        pubKeyCredParams: [
          { alg: -7, type: 'public-key' }, // ES256
          { alg: -257, type: 'public-key' }, // RS256
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
          residentKey: 'preferred',
        },
        timeout: 60000,
        attestation: 'none',
      };

      const credential = await navigator.credentials.create({
        publicKey: publicKeyCredentialCreationOptions,
      }) as PublicKeyCredential;

      if (!credential) {
        setError('Failed to create credential');
        return false;
      }

      const response = credential.response as AuthenticatorAttestationResponse;
      
      // Store credential in database
      const { error: dbError } = await supabase
        .from('user_credentials')
        .insert({
          user_id: userId,
          credential_id: bufferToBase64(credential.rawId),
          public_key: bufferToBase64(response.getPublicKey() || new ArrayBuffer(0)),
          credential_type: 'fingerprint',
          device_name: navigator.userAgent.includes('Mobile') ? 'Mobile Device' : 'Desktop',
        });

      if (dbError) {
        console.error('Database error:', dbError);
        setError('Failed to save credential');
        return false;
      }

      return true;
    } catch (err: any) {
      console.error('Registration error:', err);
      if (err.name === 'NotAllowedError') {
        setError('Authentication was cancelled or not allowed');
      } else if (err.name === 'InvalidStateError') {
        setError('A credential already exists for this user');
      } else {
        setError(err.message || 'Failed to register fingerprint');
      }
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // Authenticate with fingerprint
  const authenticate = async (email: string): Promise<{ userId: string } | null> => {
    setIsLoading(true);
    setError(null);

    try {
      const supported = await checkSupport();
      if (!supported) {
        setError('Fingerprint authentication is not supported on this device');
        return null;
      }

      // Get user's credentials from database by looking up via profile email
      const { data: profiles, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('email', email)
        .maybeSingle();

      if (profileError || !profiles) {
        setError('User not found');
        return null;
      }

      const userId = profiles['roll number'] as string;

      // Get stored credentials for this user
      const { data: credentials, error: credError } = await supabase
        .from('user_credentials')
        .select('*')
        .eq('user_id', userId);

      if (credError || !credentials || credentials.length === 0) {
        setError('No fingerprint registered for this user');
        return null;
      }

      const challenge = generateChallenge();

      const allowCredentials: PublicKeyCredentialDescriptor[] = credentials.map((cred) => ({
        type: 'public-key' as const,
        id: base64ToBuffer(cred.credential_id),
        transports: ['internal'] as AuthenticatorTransport[],
      }));

      const publicKeyCredentialRequestOptions: PublicKeyCredentialRequestOptions = {
        challenge: challenge,
        rpId: window.location.hostname,
        allowCredentials,
        userVerification: 'required',
        timeout: 60000,
      };

      const assertion = await navigator.credentials.get({
        publicKey: publicKeyCredentialRequestOptions,
      }) as PublicKeyCredential;

      if (!assertion) {
        setError('Authentication failed');
        return null;
      }

      // Update last used timestamp
      const credentialId = bufferToBase64(assertion.rawId);
      await supabase
        .from('user_credentials')
        .update({ last_used_at: new Date().toISOString() })
        .eq('credential_id', credentialId);

      return { userId };
    } catch (err: any) {
      console.error('Authentication error:', err);
      if (err.name === 'NotAllowedError') {
        setError('Authentication was cancelled or not allowed');
      } else {
        setError(err.message || 'Failed to authenticate');
      }
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  // Delete a credential
  const deleteCredential = async (credentialId: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);

    try {
      const { error: dbError } = await supabase
        .from('user_credentials')
        .delete()
        .eq('id', credentialId);

      if (dbError) {
        setError('Failed to delete credential');
        return false;
      }

      return true;
    } catch (err: any) {
      setError(err.message || 'Failed to delete credential');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // Get credentials for a user
  const getCredentials = async (userId: string) => {
    try {
      const { data, error: dbError } = await supabase
        .from('user_credentials')
        .select('*')
        .eq('user_id', userId);

      if (dbError) {
        return [];
      }

      return data || [];
    } catch {
      return [];
    }
  };

  return {
    isSupported,
    isLoading,
    error,
    checkSupport,
    registerCredential,
    authenticate,
    deleteCredential,
    getCredentials,
  };
};
