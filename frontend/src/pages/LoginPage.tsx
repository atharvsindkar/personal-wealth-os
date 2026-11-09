import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, Mail, ArrowRight, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);

    try {
      await login(email, password);
      navigate('/');
    } catch (err: any) {
      setErrorMsg(
        err.response?.data?.error?.details ||
        err.response?.data?.message ||
        'Authentication failed. Please verify your email and password.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background-light dark:bg-background-dark flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Brand / Logo */}
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-accent dark:bg-accent-dark mx-auto flex items-center justify-center text-white dark:text-gray-900 shadow-card mb-3">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-primaryText-light dark:text-primaryText-dark">
            Personal Wealth OS
          </h1>
          <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark mt-1 font-mono uppercase tracking-wider">
            Private Single-User Vault
          </p>
        </div>

        {/* Card */}
        <div className="bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark p-7 rounded-2xl shadow-card">
          <h2 className="text-sm font-semibold text-primaryText-light dark:text-primaryText-dark mb-1">
            Sign In
          </h2>
          <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark mb-5">
            Enter your credentials to unlock your financial records.
          </p>

          {errorMsg && (
            <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-negative text-xs rounded-lg">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-primaryText-light dark:text-primaryText-dark mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-secondaryText-light dark:text-secondaryText-dark absolute left-3 top-2.5" />
                <input
                  type="email"
                  required
                  placeholder="admin@personalwealth.os"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none focus:ring-1 focus:ring-accent"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-primaryText-light dark:text-primaryText-dark mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-secondaryText-light dark:text-secondaryText-dark absolute left-3 top-2.5" />
                <input
                  type="password"
                  required
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none focus:ring-1 focus:ring-accent font-mono"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full mt-2 py-2.5 px-4 bg-accent dark:bg-white text-white dark:text-black font-semibold text-xs rounded-lg hover:opacity-90 transition-all flex items-center justify-center gap-2 shadow-subtle disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verifying Argon2id Hash...</span>
                </>
              ) : (
                <>
                  <span>Unlock Vault</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>

        <div className="mt-8 text-center text-[11px] text-secondaryText-light dark:text-secondaryText-dark font-mono">
          <span>End-to-End Encrypted Session • Single-User Architecture</span>
        </div>
      </div>
    </div>
  );
};
