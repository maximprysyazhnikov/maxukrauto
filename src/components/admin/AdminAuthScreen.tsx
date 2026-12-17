import React, { useState } from 'react';
import { Lock, Shield } from 'lucide-react';

interface AdminAuthScreenProps {
  needsSetup: boolean;
  envConfigured: boolean;
  onAuthenticated: (token: string, username: string) => void;
  onBackToSite: () => void;
}

export const AdminAuthScreen: React.FC<AdminAuthScreenProps> = ({
  needsSetup,
  envConfigured,
  onAuthenticated,
  onBackToSite,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (needsSetup && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = needsSetup ? '/api/admin/auth/setup' : '/api/admin/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Authentication failed.');
        return;
      }
      onAuthenticated(data.token, data.username);
    } catch {
      setError('Network error while contacting server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F7F6F2] px-4 py-12 text-zinc-900">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-950 text-white">
            {needsSetup ? <Shield className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-zinc-950">
              {needsSetup ? 'Initialize MAXUKRAUTO Admin' : 'MAXUKRAUTO Operations Sign In'}
            </h1>
            <p className="text-xs text-zinc-500">
              {needsSetup
                ? 'First-run setup: create the administrator login and password.'
                : envConfigured
                  ? 'Sign in with your configured administrator credentials.'
                  : 'Enter your administrator credentials to manage orders and catalog.'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="adm-user" className="block text-xs font-semibold text-zinc-700">
              Username
            </label>
            <input
              id="adm-user"
              type="text"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin"
              className="mt-1.5 w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="adm-pass" className="block text-xs font-semibold text-zinc-700">
              Password
            </label>
            <input
              id="adm-pass"
              type="password"
              required
              autoComplete={needsSetup ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={needsSetup ? 'Minimum 8 characters' : 'Enter password'}
              className="mt-1.5 w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-blue-700 focus:outline-none"
            />
          </div>

          {needsSetup && (
            <div>
              <label htmlFor="adm-pass-confirm" className="block text-xs font-semibold text-zinc-700">
                Confirm Password
              </label>
              <input
                id="adm-pass-confirm"
                type="password"
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat password"
                className="mt-1.5 w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-blue-700 focus:outline-none"
              />
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:bg-zinc-400 cursor-pointer"
          >
            {submitting
              ? 'Verifying…'
              : needsSetup
                ? 'Create Admin Account'
                : 'Sign In to Dashboard'}
          </button>
        </form>

        <div className="mt-6 border-t border-zinc-100 pt-4 text-center">
          <button
            type="button"
            onClick={onBackToSite}
            className="text-xs font-medium text-zinc-500 hover:text-zinc-900 cursor-pointer"
          >
            Return to Public Storefront
          </button>
        </div>
      </div>
    </div>
  );
};
