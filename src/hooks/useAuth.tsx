import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getDataAdapter } from '../data/adapterFactory';
import { isFirebaseConfigured } from '../data/FirebaseAdapter';
import type { AdminAccount, AuthSession, Member } from '../types';
import { hashPassword, verifyPassword } from '../utils/crypto';
import { friendlyFirebaseError } from '../utils/firebaseErrors';

// ---------------------------------------------------------------------------
// Context shape
// ---------------------------------------------------------------------------
interface AuthContextValue {
  session: AuthSession | null;
  authLoading: boolean;
  isDemoMode: boolean;
  isFirebaseMode: boolean;
  loginAsAdmin: (identifier: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  loginAsMember: (identifier: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  quickDemoMemberLogin: (memberId: string) => Promise<void>;
  updateAdminCredentials: (
    currentAdminId: string,
    newId: string,
    newDisplayName: string,
    newPassword?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const SESSION_KEY = 'mess_auth_session_v1';
const FB_MODE = isFirebaseConfigured();

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const adapter = getDataAdapter();
  const isDemoMode = adapter.mode === 'local';
  const isFirebaseMode = FB_MODE;

  // authLoading: true until Firebase restores its session (or immediately false for local)
  const [authLoading, setAuthLoading] = useState(isFirebaseMode);
  const [session, setSession] = useState<AuthSession | null>(() => {
    if (isFirebaseMode) return null; // Firebase resolves asynchronously
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      return raw ? (JSON.parse(raw) as AuthSession) : null;
    } catch {
      return null;
    }
  });

  // ---- Persist session for Local mode ----
  useEffect(() => {
    if (isFirebaseMode) return;
    try {
      if (session) {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      } else {
        sessionStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // ignore
    }
  }, [session, isFirebaseMode]);

  // ---- Firebase onAuthStateChanged ----
  useEffect(() => {
    if (!isFirebaseMode) return;
    let cancelled = false;

    async function setupFirebaseAuth() {
      const { getFirebaseInstances } = await import('../data/firebaseApp');
      const { onAuthStateChanged } = await import('firebase/auth');
      const { doc, getDoc } = await import('firebase/firestore');
      const { auth, db } = getFirebaseInstances();

      const unsub = onAuthStateChanged(auth, async (fbUser) => {
        if (cancelled) return;
        if (!fbUser) {
          setSession(null);
          setAuthLoading(false);
          return;
        }
        // Determine role: check admins collection first
        try {
          const adminSnap = await getDoc(doc(db, 'admins', fbUser.uid));
          if (adminSnap.exists()) {
            const adminData = adminSnap.data() as AdminAccount;
            setSession({
              role: 'admin',
              id: fbUser.uid,
              displayName: adminData.displayName || fbUser.displayName || 'Admin',
            });
            setAuthLoading(false);
            return;
          }
          const memberSnap = await getDoc(doc(db, 'members', fbUser.uid));
          if (memberSnap.exists()) {
            const memberData = memberSnap.data() as Member;
            setSession({
              role: 'member',
              id: fbUser.uid,
              displayName: memberData.name,
            });
            setAuthLoading(false);
            return;
          }
          // Signed in but no Firestore record — sign out
          await auth.signOut();
          setSession(null);
        } catch {
          setSession(null);
        }
        setAuthLoading(false);
      });

      return unsub;
    }

    let cleanupFn: (() => void) | undefined;
    setupFirebaseAuth().then((unsub) => {
      if (!cancelled && unsub) cleanupFn = unsub;
    });
    return () => {
      cancelled = true;
      cleanupFn?.();
    };
  }, [isFirebaseMode]);

  // ---- loginAsAdmin ----
  const loginAsAdmin = useCallback(
    async (identifier: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      const clean = identifier.trim();
      if (!clean || !password) {
        return { ok: false, error: 'Please enter both email/ID and password.' };
      }

      if (isFirebaseMode) {
        const { getFirebaseInstances } = await import('../data/firebaseApp');
        const { signInWithEmailAndPassword } = await import('firebase/auth');
        const { doc, getDoc } = await import('firebase/firestore');
        const { auth, db } = getFirebaseInstances();
        try {
          const cred = await signInWithEmailAndPassword(auth, clean, password);
          const adminSnap = await getDoc(doc(db, 'admins', cred.user.uid));
          if (!adminSnap.exists()) {
            await auth.signOut();
            return { ok: false, error: 'No admin account found for this email.' };
          }
          // onAuthStateChanged will set session
          return { ok: true };
        } catch (err: unknown) {
          const code = (err as { code?: string }).code ?? '';
          return { ok: false, error: friendlyFirebaseError(code) };
        }
      }

      // Local mode
      const cleanId = clean.toLowerCase();
      const admin = await adapter.get<AdminAccount>('admins', cleanId);
      if (!admin) return { ok: false, error: 'Admin account not found.' };
      const valid = await verifyPassword(password, admin.passwordHash);
      if (!valid) return { ok: false, error: 'Incorrect admin password.' };
      setSession({ role: 'admin', id: admin.id, displayName: admin.displayName });
      return { ok: true };
    },
    [adapter, isFirebaseMode]
  );

  // ---- loginAsMember ----
  const loginAsMember = useCallback(
    async (identifier: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      const clean = identifier.trim();
      if (!clean || !password) {
        return { ok: false, error: 'Please enter your email and password.' };
      }

      if (isFirebaseMode) {
        const { getFirebaseInstances } = await import('../data/firebaseApp');
        const { signInWithEmailAndPassword } = await import('firebase/auth');
        const { doc, getDoc } = await import('firebase/firestore');
        const { auth, db } = getFirebaseInstances();
        try {
          const cred = await signInWithEmailAndPassword(auth, clean, password);
          const memberSnap = await getDoc(doc(db, 'members', cred.user.uid));
          if (!memberSnap.exists()) {
            await auth.signOut();
            return { ok: false, error: 'No member account found for this email.' };
          }
          // onAuthStateChanged will set session
          return { ok: true };
        } catch (err: unknown) {
          const code = (err as { code?: string }).code ?? '';
          return { ok: false, error: friendlyFirebaseError(code) };
        }
      }

      // Local mode
      const cleanId = clean.toLowerCase();
      const members = await adapter.getAll<Member>('members');
      const member = members.find(
        (m) => m.id.toLowerCase() === cleanId || m.email.toLowerCase() === cleanId
      );
      if (!member) return { ok: false, error: 'Member not found.' };
      const valid = await verifyPassword(password, member.passwordHash);
      if (!valid) return { ok: false, error: 'Incorrect password.' };
      setSession({ role: 'member', id: member.id, displayName: member.name });
      return { ok: true };
    },
    [adapter, isFirebaseMode]
  );

  // ---- quickDemoMemberLogin (Local only) ----
  const quickDemoMemberLogin = useCallback(
    async (memberId: string) => {
      if (isFirebaseMode) return; // no-op in Firebase mode
      const member = await adapter.get<Member>('members', memberId);
      if (member) {
        setSession({ role: 'member', id: member.id, displayName: member.name });
      }
    },
    [adapter, isFirebaseMode]
  );

  // ---- updateAdminCredentials ----
  const updateAdminCredentials = useCallback(
    async (
      currentAdminId: string,
      newId: string,
      newDisplayName: string,
      newPassword?: string
    ): Promise<{ ok: boolean; error?: string }> => {
      if (isFirebaseMode) {
        const { getFirebaseInstances } = await import('../data/firebaseApp');
        const { updatePassword } = await import('firebase/auth');
        const { doc, updateDoc } = await import('firebase/firestore');
        const { auth, db } = getFirebaseInstances();
        const fbUser = auth.currentUser;
        if (!fbUser) return { ok: false, error: 'Not signed in.' };
        try {
          // Update display name in Firestore admins doc
          await updateDoc(doc(db, 'admins', fbUser.uid), {
            displayName: newDisplayName.trim(),
          });
          // Change password if provided
          if (newPassword && newPassword.trim().length >= 6) {
            try {
              await updatePassword(fbUser, newPassword.trim());
            } catch (err: unknown) {
              const code = (err as { code?: string }).code ?? '';
              if (code === 'auth/requires-recent-login') {
                return {
                  ok: false,
                  error:
                    'For security, please log out and log back in before changing your password.',
                };
              }
              return { ok: false, error: friendlyFirebaseError(code) };
            }
          }
          // Update session display name
          setSession((prev) =>
            prev ? { ...prev, displayName: newDisplayName.trim() } : prev
          );
          return { ok: true };
        } catch (err: unknown) {
          const code = (err as { code?: string }).code ?? '';
          return { ok: false, error: friendlyFirebaseError(code) };
        }
      }

      // Local mode
      const cleanNewId = newId.trim().toLowerCase();
      if (!cleanNewId || !newDisplayName.trim()) {
        return { ok: false, error: 'Admin ID and Display Name cannot be empty.' };
      }
      const existing = await adapter.get<AdminAccount>('admins', currentAdminId);
      if (!existing) return { ok: false, error: 'Current admin account not found.' };
      const passwordHash =
        newPassword && newPassword.trim().length > 0
          ? await hashPassword(newPassword.trim())
          : existing.passwordHash;
      const updated: AdminAccount = {
        id: cleanNewId,
        displayName: newDisplayName.trim(),
        passwordHash,
      };
      if (cleanNewId !== currentAdminId) {
        const collision = await adapter.get<AdminAccount>('admins', cleanNewId);
        if (collision) return { ok: false, error: `Admin ID "${cleanNewId}" is already taken.` };
        await adapter.set('admins', cleanNewId, updated);
        await adapter.delete('admins', currentAdminId);
      } else {
        await adapter.set('admins', cleanNewId, updated);
      }
      setSession({ role: 'admin', id: updated.id, displayName: updated.displayName });
      return { ok: true };
    },
    [adapter, isFirebaseMode]
  );

  // ---- logout ----
  const logout = useCallback(async () => {
    if (isFirebaseMode) {
      const { getFirebaseInstances } = await import('../data/firebaseApp');
      const { signOut } = await import('firebase/auth');
      const { auth } = getFirebaseInstances();
      await signOut(auth);
    }
    setSession(null);
  }, [isFirebaseMode]);

  return (
    <AuthContext.Provider
      value={{
        session,
        authLoading,
        isDemoMode,
        isFirebaseMode,
        loginAsAdmin,
        loginAsMember,
        quickDemoMemberLogin,
        updateAdminCredentials,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
