import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { auth, logOut, signInWithGoogle } from '../lib/firebase.ts';

export type UserRole = 'ophthalmologist' | 'researcher' | 'administrator';

export interface AuthUser {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  specialty: string;
  institution: string;
  isDemo: boolean;
}

export interface ServerCapabilities {
  geminiConfigured: boolean;
  retinalInferenceConfigured: boolean;
  octInferenceConfigured: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  capabilities: ServerCapabilities;
  signInDemo: (role: UserRole) => Promise<void>;
  signInGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  apiFetch: (input: string, init?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [demoToken, setDemoToken] = useState<string | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [capabilities, setCapabilities] = useState<ServerCapabilities>({
    geminiConfigured: false,
    retinalInferenceConfigured: false,
    octInferenceConfigured: false,
  });

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d) => {
        if (d.capabilities) setCapabilities(d.capabilities);
      })
      .catch(() => {});

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        try {
          const token = await fbUser.getIdToken();
          const res = await fetch('/api/auth/me', {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok) {
            const data = await res.json();
            setUser(data.user);
            if (data.capabilities) setCapabilities(data.capabilities);
          }
        } catch (err) {
          console.error('Firebase user sync error:', err);
        }
      }
      setLoading(false);
    });

    return () => unsub();
  }, []);

  const signInDemo = useCallback(async (role: UserRole) => {
    const res = await fetch('/api/auth/demo-session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Unable to start demonstration session.');
    }
    setDemoToken(data.token);
    setUser(data.user);
    if (data.capabilities) setCapabilities(data.capabilities);
  }, []);

  const signInGoogle = useCallback(async () => {
    const cred = await signInWithGoogle();
    const token = await cred.user.getIdToken();
    const res = await fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to verify Google session.');
    }
    setDemoToken(null);
    setFirebaseUser(cred.user);
    setUser(data.user);
    if (data.capabilities) setCapabilities(data.capabilities);
  }, []);

  const logout = useCallback(async () => {
    setDemoToken(null);
    setUser(null);
    if (firebaseUser) {
      await logOut();
    }
  }, [firebaseUser]);

  const apiFetch = useCallback(
    async (input: string, init: RequestInit = {}): Promise<Response> => {
      const headers = new Headers(init.headers);
      let activeToken = demoToken;
      if (!activeToken && firebaseUser) {
        activeToken = await firebaseUser.getIdToken();
      }
      if (activeToken) {
        headers.set('Authorization', `Bearer ${activeToken}`);
      }
      if (typeof init.body === 'string' && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      return fetch(input, { ...init, headers });
    },
    [demoToken, firebaseUser],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        capabilities,
        signInDemo,
        signInGoogle,
        logout,
        apiFetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
