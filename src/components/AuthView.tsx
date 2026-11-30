import React, { useState } from 'react';
import { KeyRound, LogOut, ShieldCheck, UserCheck } from 'lucide-react';
import { useAuth, extractApiError } from '../context/AuthContext';
import { api } from '../services/api';

import type { AppView } from './TopBar';

interface AuthViewProps {
  onSuccessNavigate: (role: 'customer' | 'admin') => void;
  onNavigateView?: (view: AppView) => void;
}

export const AuthView: React.FC<AuthViewProps> = ({
  onSuccessNavigate,
  onNavigateView,
}) => {
  const {
    user,
    loginWithEmail,
    registerCustomer,
    loginWithGoogle,
    logout,
    refreshProfile,
  } = useAuth();

  const [tab, setTab] = useState<'login' | 'register'>('login');

  // Auth form fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  // Profile & password change fields (when signed in)
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profileEmail, setProfileEmail] = useState(user?.email || '');
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [pwErr, setPwErr] = useState<string | null>(null);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFieldErrors({});
    try {
      let signedUser;
      if (tab === 'login') {
        signedUser = await loginWithEmail(email, password);
      } else {
        signedUser = await registerCustomer(name, email, password);
      }
      onSuccessNavigate(signedUser.role);
    } catch (err) {
      const parsed = extractApiError(err);
      setError(parsed.message);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const signedUser = await loginWithGoogle();
      onSuccessNavigate(signedUser.role);
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setProfileMsg(null);
    setProfileErr(null);
    try {
      await api.patch(`/users/${user.id}`, {
        name: profileName || user.name,
        email: profileEmail || user.email,
      });
      await refreshProfile();
      setProfileMsg('Profile updated successfully.');
    } catch (err) {
      setProfileErr(extractApiError(err).message);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    setPwErr(null);
    try {
      await api.post('/auth/change-password', {
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setPwMsg('Password changed and active session rotated.');
    } catch (err) {
      setPwErr(extractApiError(err).message);
    }
  };

  if (user) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-10 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <UserCheck className="h-4 w-4 text-emerald-700" />
              <span>
                {user.role === 'admin' ? 'Administrator Account' : 'Customer Account'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-700">
                {user.status === 'active' ? 'Active' : 'Inactive'}
              </span>
            </div>
            <h1 className="neser-display mt-1 text-2xl font-bold text-slate-900">
              {user.name}
            </h1>
            <p className="text-sm text-slate-600">{user.email}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {onNavigateView && (
              <button
                type="button"
                onClick={() =>
                  onNavigateView(user.role === 'admin' ? 'operations' : 'bookings')
                }
                className="neser-btn neser-btn-secondary"
              >
                {user.role === 'admin' ? 'Operations Console' : 'My Bookings'}
              </button>
            )}
            <button
              type="button"
              onClick={() => logout()}
              className="neser-btn neser-btn-secondary text-red-700 hover:bg-red-50"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <form onSubmit={handleUpdateProfile} className="neser-card p-6 space-y-4">
            <h2 className="neser-display text-lg font-semibold text-slate-900">
              Profile Details
            </h2>

            <div>
              <label
                htmlFor="profile-name"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Full Name
              </label>
              <input
                id="profile-name"
                type="text"
                value={profileName || user.name}
                onChange={(e) => setProfileName(e.target.value)}
                className="neser-input"
                required
              />
            </div>

            <div>
              <label
                htmlFor="profile-email"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Email Address
              </label>
              <input
                id="profile-email"
                type="email"
                value={profileEmail || user.email}
                onChange={(e) => setProfileEmail(e.target.value)}
                className="neser-input"
                required
              />
            </div>

            {profileMsg && (
              <p className="text-xs font-medium text-emerald-700">{profileMsg}</p>
            )}
            {profileErr && (
              <p className="text-xs font-medium text-red-700">{profileErr}</p>
            )}

            <button type="submit" className="neser-btn neser-btn-primary">
              Save Profile
            </button>
          </form>

          <form onSubmit={handleChangePassword} className="neser-card p-6 space-y-4">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-slate-500" />
              <h2 className="neser-display text-lg font-semibold text-slate-900">
                Change Password
              </h2>
            </div>

            <div>
              <label
                htmlFor="current-password"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Current Password
              </label>
              <input
                id="current-password"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Required for password accounts"
                className="neser-input"
              />
            </div>

            <div>
              <label
                htmlFor="new-password"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                New Password (min 8 characters)
              </label>
              <input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="neser-input"
                required
              />
            </div>

            {pwMsg && <p className="text-xs font-medium text-emerald-700">{pwMsg}</p>}
            {pwErr && <p className="text-xs font-medium text-red-700">{pwErr}</p>}

            <button type="submit" className="neser-btn neser-btn-secondary">
              Update Password
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-6 py-12">
      <div className="neser-card p-6 space-y-6">
        <div>
          <h1 className="neser-display text-2xl font-bold text-slate-900">
            {tab === 'login' ? 'Sign in to Neser Hospitality' : 'Create Guest Account'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage your upcoming reservations, check-in preferences, and receipts.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setError(null);
              setFieldErrors({});
            }}
            className={`flex-1 rounded-md py-1.5 text-xs font-medium transition-colors ${
              tab === 'login'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('register');
              setError(null);
              setFieldErrors({});
            }}
            className={`flex-1 rounded-md py-1.5 text-xs font-medium transition-colors ${
              tab === 'register'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleAuthSubmit} className="space-y-4">
          {tab === 'register' && (
            <div>
              <label
                htmlFor="auth-name"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Morgan"
                className="neser-input"
                required
              />
              {fieldErrors.name && (
                <p className="mt-1 text-xs text-red-700">{fieldErrors.name[0]}</p>
              )}
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="neser-input"
              required
            />
            {fieldErrors.email && (
              <p className="mt-1 text-xs text-red-700">{fieldErrors.email[0]}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="neser-input"
              required
            />
            {fieldErrors.password && (
              <p className="mt-1 text-xs text-red-700">{fieldErrors.password[0]}</p>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="neser-btn neser-btn-primary w-full"
          >
            {submitting
              ? 'Please wait...'
              : tab === 'login'
                ? 'Sign In'
                : 'Create Account'}
          </button>
        </form>

        <div className="space-y-3 border-t border-slate-200 pt-4">
          <button
            type="button"
            disabled={submitting}
            onClick={handleGoogleSignIn}
            className="neser-btn neser-btn-secondary w-full"
          >
            <ShieldCheck className="h-4 w-4 text-[#1E3A5F]" />
            <span>Continue with Google</span>
          </button>
        </div>
      </div>
    </div>
  );
};
