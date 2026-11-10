import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Mail, ArrowRight, Loader2 } from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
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
    <div className="min-h-screen bento-bg flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Brand / Logo */}
        <div className="text-center mb-8">
          <BrandLogo className="w-14 h-14 mx-auto mb-3 shadow-card rounded-2xl" />
          <h1 className="font-display text-2xl font-bold tracking-tight text-primaryText-light dark:text-primaryText-dark">
            Personal Wealth OS
          </h1>
          <p className="inline-block mt-2 px-3 py-0.5 rounded-full bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark text-[11px] font-medium text-secondaryText-light dark:text-secondaryText-dark shadow-subtle">
            Private Single-User Vault
          </p>
        </div>

        {/* Bento Precision Card */}
        <div className="bento-card p-7 shadow-card">
          <h2 className="font-display text-base font-bold text-primaryText-light dark:text-primaryText-dark mb-1">
            Sign In
          </h2>
          <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark mb-5">
            Enter your credentials to unlock your financial records.
          </p>

          {errorMsg && (
            <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-negative text-xs font-medium rounded-xl">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-primaryText-light dark:text-primaryText-dark mb-1">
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
                  className="w-full pl-9 pr-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-xl text-primaryText-light dark:text-primaryText-dark focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-primaryText-light dark:text-primaryText-dark mb-1">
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
                  className="w-full pl-9 pr-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-xl text-primaryText-light dark:text-primaryText-dark focus:outline-none focus:ring-2 focus:ring-blue-500/30 font-mono"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="bento-btn-primary w-full mt-2 py-2.5 disabled:opacity-50"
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
