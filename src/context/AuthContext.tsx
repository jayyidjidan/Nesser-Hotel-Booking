import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import { api, extractApiError, setApiToken } from '../services/api';
import type { ApiResponse, User } from '../types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  needsAdminSetup: boolean;
  authMode: 'jwt' | 'firebase' | null;
  refreshAdminStatus: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<User>;
  registerCustomer: (name: string, email: string, password: string) => Promise<User>;
  claimAdmin: (name: string, email: string, password: string) => Promise<User>;
  loginWithGoogle: () => Promise<User>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [authMode, setAuthMode] = useState<'jwt' | 'firebase' | null>(null);
  const [loading, setLoading] = useState(true);
  const [needsAdminSetup, setNeedsAdminSetup] = useState(false);

  const refreshAdminStatus = useCallback(async () => {
    try {
      const res = await api.get<
        ApiResponse<{ has_admin: boolean; needs_admin_setup: boolean }>
      >('/auth/admin-status');
      setNeedsAdminSetup(Boolean(res.data.data?.needs_admin_setup));
    } catch {
      // Ignore silent status check errors
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    try {
      const res = await api.get<ApiResponse<User>>('/auth/me');
      setUser(res.data.data);
    } catch {
      setUser(null);
      setApiToken(null);
      setAuthMode(null);
    }
  }, []);

  useEffect(() => {
    refreshAdminStatus();
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        try {
          const idToken = await fbUser.getIdToken();
          setApiToken(idToken);
          const res = await api.get<ApiResponse<User>>('/auth/me');
          setUser(res.data.data);
          setAuthMode('firebase');
        } catch {
          setUser(null);
          setApiToken(null);
          setAuthMode(null);
        }
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [refreshAdminStatus]);

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    const res = await api.post<ApiResponse<{ user: User; token: string }>>(
      '/auth/login',
      { email, password }
    );
    const { user: loggedInUser, token } = res.data.data;
    setApiToken(token);
    setUser(loggedInUser);
    setAuthMode('jwt');
    return loggedInUser;
  }, []);

  const registerCustomer = useCallback(
    async (name: string, email: string, password: string) => {
      const res = await api.post<ApiResponse<{ user: User; token: string }>>(
        '/auth/register',
        { name, email, password }
      );
      const { user: createdUser, token } = res.data.data;
      setApiToken(token);
      setUser(createdUser);
      setAuthMode('jwt');
      return createdUser;
    },
    []
  );

  const claimAdmin = useCallback(
    async (name: string, email: string, password: string) => {
      const res = await api.post<ApiResponse<{ user: User; token: string }>>(
        '/auth/claim-admin',
        { name, email, password }
      );
      const { user: adminUser, token } = res.data.data;
      setApiToken(token);
      setUser(adminUser);
      setAuthMode('jwt');
      setNeedsAdminSetup(false);
      return adminUser;
    },
    []
  );

  const loginWithGoogle = useCallback(async () => {
    const credential = await signInWithPopup(auth, googleAuthProvider);
    const idToken = await credential.user.getIdToken();
    setApiToken(idToken);
    const res = await api.get<ApiResponse<User>>('/auth/me');
    setUser(res.data.data);
    setAuthMode('firebase');
    return res.data.data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Proceed with local session clear even if token already expired
    }
    if (authMode === 'firebase' || auth.currentUser) {
      try {
        await signOut(auth);
      } catch {
        // Ignore firebase signOut error
      }
    }
    setApiToken(null);
    setUser(null);
    setAuthMode(null);
  }, [authMode]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        needsAdminSetup,
        authMode,
        refreshAdminStatus,
        refreshProfile,
        loginWithEmail,
        registerCustomer,
        claimAdmin,
        loginWithGoogle,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}

export { extractApiError };
