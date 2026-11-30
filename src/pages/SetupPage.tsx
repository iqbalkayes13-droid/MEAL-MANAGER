/**
 * SetupPage – first-admin bootstrap.
 * Shown automatically when Firebase mode is active and no admin has been created yet.
 * Reads appConfig/setup; if adminCreated === true → redirect to /login.
 */
import React, { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ShieldCheck, UtensilsCrossed } from 'lucide-react';
import { isFirebaseConfigured } from '../data/FirebaseAdapter';
import { useAuth } from '../hooks/useAuth';
import { Button, Card } from '../components/ui';

const FB_MODE = isFirebaseConfigured();

export default function SetupPage() {
  const { session } = useAuth();
  const navigate = useNavigate();

  const [checking, setChecking] = useState(true);
  const [alreadyDone, setAlreadyDone] = useState(false);

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // If not Firebase mode, redirect away – setup isn't needed.
  if (!FB_MODE) {
    return <Navigate to="/login" replace />;
  }

  // If already logged in, go home.
  if (session) {
    return <Navigate to="/" replace />;
  }

  // Check if setup is already complete.
  useEffect(() => {
    async function checkSetup() {
      try {
        const { getFirebaseInstances } = await import('../data/firebaseApp');
        const { doc, getDoc } = await import('firebase/firestore');
        const { db } = getFirebaseInstances();
        const snap = await getDoc(doc(db, 'appConfig', 'setup'));
        if (snap.exists() && snap.data()?.adminCreated === true) {
          setAlreadyDone(true);
        }
      } catch {
        // Firestore not reachable yet – allow form to show
      }
      setChecking(false);
    }
    void checkSetup();
  }, []);

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream-ivory">
        <p className="text-muted-olive">Checking setup…</p>
      </div>
    );
  }

  if (alreadyDone) {
    return <Navigate to="/login" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!displayName.trim()) {
      setError('Display name is required.');
      return;
    }
    if (!email.trim()) {
      setError('Email is required.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setBusy(true);
    try {
      const { getFirebaseInstances } = await import('../data/firebaseApp');
      const { createUserWithEmailAndPassword } = await import('firebase/auth');
      const { doc, setDoc } = await import('firebase/firestore');
      const { auth, db } = getFirebaseInstances();

      // 1. Create Firebase Auth account
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const uid = cred.user.uid;

      // 2. Write admins doc (UID as key)
      await setDoc(doc(db, 'admins', uid), {
        id: uid,
        displayName: displayName.trim(),
        email: email.trim(),
        passwordHash: '', // unused in Firebase mode
        createdAt: new Date().toISOString(),
      });

      // 3. Mark setup complete (prevents this page from showing again)
      await setDoc(doc(db, 'appConfig', 'setup'), {
        adminCreated: true,
        createdAt: new Date().toISOString(),
      });

      // onAuthStateChanged in useAuth will set the session → navigate to /
      navigate('/', { replace: true });
    } catch (err: unknown) {
      const { friendlyFirebaseError } = await import('../utils/firebaseErrors');
      const code = (err as { code?: string }).code ?? '';
      setError(friendlyFirebaseError(code));
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-cream-ivory px-4 py-8">
      <div className="w-full max-w-md space-y-5">
        {/* Header */}
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-sage-olive text-forest-ink shadow-sm">
            <UtensilsCrossed className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-extrabold text-forest-ink">First-Time Setup</h1>
          <p className="text-sm text-muted-olive">প্রথম অ্যাডমিন অ্যাকাউন্ট তৈরি করুন</p>
        </div>

        <Card className="space-y-4">
          <div className="flex items-center gap-2 rounded-xl bg-pale-meadow px-3 py-2 text-xs text-forest-ink">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              This page appears only once. After creating the first admin account it will
              redirect to login automatically.
            </span>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl bg-terracotta-rust px-3 py-2 text-xs font-semibold text-white"
            >
              {error}
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-forest-ink">
                Your Name (Display Name)
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g., Nafis"
                autoComplete="name"
                className="min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm text-forest-ink focus:outline-none focus:ring-2 focus:ring-sage-olive"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-forest-ink">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                autoComplete="email"
                className="min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm text-forest-ink focus:outline-none focus:ring-2 focus:ring-sage-olive"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-forest-ink">
                Password <span className="font-normal text-muted-olive">(min 6 characters)</span>
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                className="min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm text-forest-ink focus:outline-none focus:ring-2 focus:ring-sage-olive"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-forest-ink">
                Confirm Password
              </label>
              <input
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete="new-password"
                className="min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm text-forest-ink focus:outline-none focus:ring-2 focus:ring-sage-olive"
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              disabled={busy}
              className="w-full"
            >
              {busy ? 'Creating Account…' : 'Create Admin Account'}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
