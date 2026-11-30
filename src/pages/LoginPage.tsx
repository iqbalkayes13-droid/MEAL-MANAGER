import React, { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ShieldCheck, User, UserPlus, UtensilsCrossed } from 'lucide-react';
import { DEMO_ADMIN_CREDS, DEMO_MEMBER_PASSWORD } from '../data/seedData';
import { useAuth } from '../hooks/useAuth';
import { MAX_MEMBERS, useMembers } from '../hooks/useMembers';
import { Button, Card } from '../components/ui';
import type { Member } from '../types';

export default function LoginPage() {
  const { session, isDemoMode, isFirebaseMode, loginAsAdmin, loginAsMember, quickDemoMemberLogin } =
    useAuth();
  const { members } = useMembers();

  const [tab, setTab] = useState<'member' | 'admin'>('member');
  const [memberMode, setMemberMode] = useState<'signin' | 'signup'>('signin');

  // Sign In inputs
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Sign Up inputs
  const [name, setName] = useState('');
  const [flatRoom, setFlatRoom] = useState('');
  const [phone, setPhone] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (session) {
    return <Navigate to="/" replace />;
  }

  // Handle Sign In
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const res =
      tab === 'admin'
        ? await loginAsAdmin(identifier, password)
        : await loginAsMember(identifier, password);
    setBusy(false);
    if (!res.ok) {
      setError(res.error || 'Login failed.');
    }
  };

  // Handle Member Sign Up
  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (members.length >= MAX_MEMBERS) {
      setError(`Hostel mess is at maximum capacity (${MAX_MEMBERS} members).`);
      return;
    }
    if (!name.trim()) {
      setError('Full Name is required.');
      return;
    }
    if (!signupEmail.trim()) {
      setError('Email address is required.');
      return;
    }
    if (signupPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (signupPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setBusy(true);

    if (isFirebaseMode) {
      try {
        const { getFirebaseInstances } = await import('../data/firebaseApp');
        const { createUserWithEmailAndPassword } = await import('firebase/auth');
        const { doc, setDoc } = await import('firebase/firestore');
        const { auth, db } = getFirebaseInstances();

        const cred = await createUserWithEmailAndPassword(
          auth,
          signupEmail.trim(),
          signupPassword
        );
        const uid = cred.user.uid;

        const newMember: Member = {
          id: uid,
          name: name.trim(),
          flatRoom: flatRoom.trim() || 'TBD',
          dept: 'CSE',
          phone: phone.trim(),
          email: signupEmail.trim(),
          passwordHash: '',
          role: 'member',
          status: 'active',
          longLeave: false,
          joinedAt: new Date().toISOString().slice(0, 10),
        };

        await setDoc(doc(db, 'members', uid), newMember);
        // onAuthStateChanged in useAuth will automatically detect user & member doc and set session
      } catch (err: unknown) {
        const { friendlyFirebaseError } = await import('../utils/firebaseErrors');
        const code = (err as { code?: string }).code ?? '';
        setError(friendlyFirebaseError(code));
        setBusy(false);
      }
    } else {
      // Local mode fallback
      try {
        const { getDataAdapter } = await import('../data/adapterFactory');
        const { hashPassword } = await import('../utils/crypto');
        const adapter = getDataAdapter();
        const baseId = name
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_');
        const id = `${baseId}_${Date.now().toString().slice(-4)}`;
        const pHash = await hashPassword(signupPassword);

        const newMember: Member = {
          id,
          name: name.trim(),
          flatRoom: flatRoom.trim() || 'TBD',
          dept: 'CSE',
          phone: phone.trim(),
          email: signupEmail.trim(),
          passwordHash: pHash,
          role: 'member',
          status: 'active',
          longLeave: false,
          joinedAt: new Date().toISOString().slice(0, 10),
        };

        await adapter.set('members', id, newMember);
        await loginAsMember(signupEmail, signupPassword);
      } catch {
        setError('Could not complete registration.');
        setBusy(false);
      }
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-cream-ivory px-4 py-8">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-sage-olive text-forest-ink shadow-sm">
            <UtensilsCrossed className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-extrabold text-forest-ink">Mess &amp; Meal Manager</h1>
          <p className="text-sm text-muted-olive">
            মেস ও মিল ম্যানেজার • Golden Summer Fields
          </p>
        </div>

        <Card className="space-y-4">
          {/* Main Role Tabs */}
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-cream-ivory p-1">
            <button
              type="button"
              onClick={() => {
                setTab('member');
                setError('');
              }}
              className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg text-sm font-bold transition-colors ${
                tab === 'member'
                  ? 'bg-sage-olive text-forest-ink shadow-sm'
                  : 'text-muted-olive hover:text-forest-ink'
              }`}
            >
              <User className="h-4 w-4" aria-hidden="true" />
              Member (মেম্বার)
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('admin');
                setError('');
              }}
              className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg text-sm font-bold transition-colors ${
                tab === 'admin'
                  ? 'bg-sage-olive text-forest-ink shadow-sm'
                  : 'text-muted-olive hover:text-forest-ink'
              }`}
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Admin (ম্যানেজার)
            </button>
          </div>

          {/* Member Sub-mode: Sign In vs Sign Up */}
          {tab === 'member' && (
            <div className="flex rounded-lg border border-border-sand bg-cream-ivory p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setMemberMode('signin');
                  setError('');
                }}
                className={`flex-1 rounded py-1.5 text-center transition-colors ${
                  memberMode === 'signin'
                    ? 'bg-warm-sand text-forest-ink shadow-xs font-bold'
                    : 'text-muted-olive hover:text-forest-ink'
                }`}
              >
                Sign In (লগইন)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMemberMode('signup');
                  setError('');
                }}
                className={`flex-1 rounded py-1.5 text-center transition-colors ${
                  memberMode === 'signup'
                    ? 'bg-warm-sand text-forest-ink shadow-xs font-bold'
                    : 'text-muted-olive hover:text-forest-ink'
                }`}
              >
                Sign Up (নতুন রেজিস্ট্রেশন)
              </button>
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-xl bg-terracotta-rust px-3 py-2 text-xs font-semibold text-white"
            >
              {error}
            </p>
          )}

          {/* 1. MEMBER SIGN UP FORM */}
          {tab === 'member' && memberMode === 'signup' && (
            <form onSubmit={handleSignUp} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-forest-ink">
                  Full Name (আপনার পুরো নাম) *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Elham Hossain"
                  autoComplete="name"
                  className="min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm text-forest-ink focus:outline-none focus:ring-2 focus:ring-sage-olive"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-forest-ink">
                    Flat / Room (রুম নং)
                  </label>
                  <input
                    type="text"
                    value={flatRoom}
                    onChange={(e) => setFlatRoom(e.target.value)}
                    placeholder="Flat 263 / Room 4"
                    className="min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm text-forest-ink focus:outline-none focus:ring-2 focus:ring-sage-olive"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-forest-ink">
                    Phone (মোবাইল)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="017xxxxxxxx"
                    autoComplete="tel"
                    className="min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm text-forest-ink focus:outline-none focus:ring-2 focus:ring-sage-olive"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-forest-ink">
                  Email Address (ইমেইল) *
                </label>
                <input
                  type="email"
                  required
                  value={signupEmail}
                  onChange={(e) => setSignupEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  className="min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm text-forest-ink focus:outline-none focus:ring-2 focus:ring-sage-olive"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-forest-ink">
                    Password (পাসওয়ার্ড) *
                  </label>
                  <input
                    type="password"
                    required
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                    placeholder="Min 6 chars"
                    autoComplete="new-password"
                    className="min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm text-forest-ink focus:outline-none focus:ring-2 focus:ring-sage-olive"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-forest-ink">
                    Confirm (কনফার্ম) *
                  </label>
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-type password"
                    autoComplete="new-password"
                    className="min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm text-forest-ink focus:outline-none focus:ring-2 focus:ring-sage-olive"
                  />
                </div>
              </div>

              <Button type="submit" variant="cta" className="w-full flex items-center justify-center gap-2" disabled={busy}>
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                {busy ? 'Creating Account…' : 'Register & Enter / অ্যাকাউন্ট খুলুন'}
              </Button>

              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => setMemberMode('signin')}
                  className="text-xs text-forest-ink hover:underline"
                >
                  Already have an account? <strong>Sign In</strong>
                </button>
              </div>
            </form>
          )}

          {/* 2. REGULAR SIGN IN FORM (MEMBER SIGN IN OR ADMIN SIGN IN) */}
          {(tab === 'admin' || memberMode === 'signin') && (
            <form onSubmit={handleSignIn} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-forest-ink">
                  {tab === 'admin'
                    ? isFirebaseMode
                      ? 'Admin Email'
                      : 'Admin ID'
                    : 'Email Address (আপনার ইমেইল)'}
                </label>
                <input
                  type={isFirebaseMode || tab === 'member' ? 'email' : 'text'}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={
                    tab === 'admin'
                      ? isFirebaseMode
                        ? 'admin@example.com'
                        : 'admin or nafis'
                      : 'you@example.com'
                  }
                  autoComplete={isFirebaseMode || tab === 'member' ? 'email' : 'username'}
                  className="min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm text-forest-ink focus:outline-none focus:ring-2 focus:ring-sage-olive"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-forest-ink">
                  Password (পাসওয়ার্ড)
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm text-forest-ink focus:outline-none focus:ring-2 focus:ring-sage-olive"
                />
              </div>

              <Button type="submit" variant="cta" className="w-full" disabled={busy}>
                {busy ? 'Signing in…' : `Sign in as ${tab === 'admin' ? 'Admin' : 'Member'}`}
              </Button>
            </form>
          )}

          {/* Links for Member Sign In */}
          {tab === 'member' && memberMode === 'signin' && (
            <div className="pt-1 text-center">
              <button
                type="button"
                onClick={() => setMemberMode('signup')}
                className="text-xs text-forest-ink hover:underline"
              >
                Don't have an account yet? <span className="font-bold underline">Sign Up (নতুন মেম্বার রেজিস্ট্রেশন)</span>
              </button>
            </div>
          )}

          {/* Firebase mode: setup link for admin */}
          {isFirebaseMode && tab === 'admin' && (
            <div className="pt-1 text-center">
              <Link
                to="/setup"
                className="text-xs font-semibold text-forest-ink underline hover:text-muted-olive"
              >
                First time manager? Create Initial Admin Account →
              </Link>
            </div>
          )}

          {/* Demo mode admin chips */}
          {isDemoMode && tab === 'admin' && (
            <div className="rounded-xl border border-border-sand bg-pale-meadow p-3 text-xs text-forest-ink">
              <p className="font-bold">Demo Admin Logins:</p>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {DEMO_ADMIN_CREDS.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => {
                      setIdentifier(a.id);
                      setPassword(a.password);
                    }}
                    className="min-h-[36px] rounded-lg border border-border-sand bg-cream-ivory px-2.5 py-1 font-semibold hover:bg-sage-olive"
                  >
                    {a.id} / {a.password}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Demo mode member quick-login */}
          {isDemoMode && tab === 'member' && memberMode === 'signin' && (
            <div className="space-y-2 rounded-xl border border-border-sand bg-pale-meadow p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-forest-ink">Quick Demo Login (One-Tap)</span>
                <span className="text-muted-olive">Pass: {DEMO_MEMBER_PASSWORD}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {members.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => void quickDemoMemberLogin(m.id)}
                    className="min-h-[36px] rounded-lg border border-border-sand bg-cream-ivory px-2.5 py-1 text-xs font-semibold text-forest-ink hover:bg-sage-olive"
                  >
                    {m.name.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
