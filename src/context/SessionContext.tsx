import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { isApiError, loadToken, setToken, setUnauthorizedHandler } from '../api/client';
import { ApiUser, getMe, logout, NextStep, ProfileBody, updateProfile } from '../api/dietitian';
import { RootStackParamList } from '../navigation/types';
import { useRegistration } from './RegistrationContext';

export type SessionStatus = 'loading' | 'signedOut' | 'signedIn';

type Ctx = {
  status: SessionStatus;
  user: ApiUser | null;
  /** after Verify OTP */
  signIn: (token: string, user: ApiUser) => Promise<void>;
  signOut: (opts?: { callApi?: boolean }) => Promise<void>;
  refreshUser: () => Promise<ApiUser | null>;
  /** PUT /me */
  saveProfile: (body: ProfileBody) => Promise<ApiUser>;
  /** keep the cached user in sync after another call returns a fresh one */
  setUser: (user: ApiUser) => void;
};

const USER_KEY = 'dietitian.auth.user';

const SessionContext = createContext<Ctx | null>(null);

/** Where `next_step` sends the dietitian after login / launch. */
export function routeForStep(step: NextStep | undefined): keyof RootStackParamList {
  switch (step) {
    case 'documents':
      return 'IdentityVerification';
    case 'profile':
      return 'ProfessionalProfile';
    case 'pending':
    case 'rejected':
      return 'VerificationPending';
    default:
      return 'Main';
  }
}

export function SessionProvider({ children, onSignedOut }: { children: React.ReactNode; onSignedOut?: () => void }) {
  const { fillFromUser, reset: resetForm } = useRegistration();
  const [status, setStatus] = useState<SessionStatus>('loading');
  const [user, setUserState] = useState<ApiUser | null>(null);

  const setUser = useCallback((u: ApiUser) => {
    setUserState(u);
    AsyncStorage.setItem(USER_KEY, JSON.stringify(u)).catch(() => {});
  }, []);

  // prefill the registration / profile form at login and launch only — refilling it after
  // every save would wipe answers the server hasn't received yet
  const loadUser = useCallback(
    (u: ApiUser) => {
      setUser(u);
      fillFromUser(u);
    },
    [setUser, fillFromUser],
  );

  const clear = useCallback(async () => {
    await setToken(null);
    AsyncStorage.removeItem(USER_KEY).catch(() => {});
    setUserState(null);
    resetForm();
    setStatus('signedOut');
  }, [resetForm]);

  // restore the saved session on launch
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const token = await loadToken();
      if (!token) {
        !cancelled && setStatus('signedOut');
        return;
      }
      try {
        const cached = await AsyncStorage.getItem(USER_KEY);
        if (cached && !cancelled) {
          loadUser(JSON.parse(cached));
          setStatus('signedIn');
        }
      } catch {}
      try {
        const { user: fresh } = await getMe();
        if (!cancelled) {
          loadUser(fresh);
          setStatus('signedIn');
        }
      } catch (e) {
        if (cancelled) {
          return;
        }
        if (isApiError(e) && (e.status === 401 || e.status === 403)) {
          await clear();
        } else {
          setStatus(s => (s === 'loading' ? 'signedIn' : s));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // token rejected mid-session → back to the start
  useEffect(() => {
    setUnauthorizedHandler(() => {
      clear().then(() => onSignedOut?.());
    });
    return () => setUnauthorizedHandler(null);
  }, [clear, onSignedOut]);

  const signIn = useCallback(
    async (token: string, u: ApiUser) => {
      await setToken(token);
      loadUser(u);
      setStatus('signedIn');
    },
    [loadUser],
  );

  const signOut = useCallback(
    async ({ callApi = true } = {}) => {
      if (callApi) {
        try {
          await logout();
        } catch {}
      }
      await clear();
    },
    [clear],
  );

  const refreshUser = useCallback(async () => {
    try {
      const { user: fresh } = await getMe();
      setUser(fresh);
      return fresh;
    } catch {
      return null;
    }
  }, [setUser]);

  const saveProfile = useCallback(
    async (body: ProfileBody) => {
      const { user: fresh } = await updateProfile(body);
      setUser(fresh);
      return fresh;
    },
    [setUser],
  );

  const value = useMemo<Ctx>(
    () => ({ status, user, signIn, signOut, refreshUser, saveProfile, setUser }),
    [status, user, signIn, signOut, refreshUser, saveProfile, setUser],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error('useSession must be used inside SessionProvider');
  }
  return ctx;
}

/** id of an approved, signed-in dietitian — practice data loads only then */
export function useApprovedUserId() {
  const { status, user } = useSession();
  return status === 'signedIn' && user?.verification.status === 'approved' ? user.id : null;
}
