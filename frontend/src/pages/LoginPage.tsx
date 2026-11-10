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
    <div className="min-h-screen neo-mesh-bg flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Brand / Logo */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-[#A3E635] border-2 border-gray-900 mx-auto flex items-center justify-center text-gray-950 shadow-[4px_4px_0px_0px_#111827] mb-3">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-primaryText-light dark:text-primaryText-dark">
            Personal Wealth OS
          </h1>
          <p className="inline-block mt-2 px-3 py-0.5 rounded-lg bg-white/80 dark:bg-slate-800/80 border-2 border-gray-900 dark:border-slate-200/70 text-[10px] font-mono font-bold uppercase tracking-wider shadow-[2px_2px_0px_0px_#111827]">
            Private Single-User Vault
          </p>
        </div>

        {/* Neo-Glass Brutalist Card */}
        <div className="neo-card p-7">
          <h2 className="font-display text-base font-bold text-primaryText-light dark:text-primaryText-dark mb-1">
            Sign In
          </h2>
          <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark mb-5">
            Enter your credentials to unlock your financial records.
          </p>

          {errorMsg && (
            <div className="mb-4 p-3 bg-red-100 dark:bg-red-950/60 border-2 border-gray-900 dark:border-red-400 text-negative text-xs font-semibold rounded-xl shadow-[2px_2px_0px_0px_#111827]">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-primaryText-light dark:text-primaryText-dark mb-1">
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
                  className="w-full pl-9 pr-3 py-2 text-xs bg-white/80 dark:bg-slate-800/80 border-2 border-gray-900 dark:border-slate-200/70 rounded-xl text-primaryText-light dark:text-primaryText-dark focus:outline-none focus:ring-2 focus:ring-[#A3E635]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-primaryText-light dark:text-primaryText-dark mb-1">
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
                  className="w-full pl-9 pr-3 py-2 text-xs bg-white/80 dark:bg-slate-800/80 border-2 border-gray-900 dark:border-slate-200/70 rounded-xl text-primaryText-light dark:text-primaryText-dark focus:outline-none focus:ring-2 focus:ring-[#A3E635] font-mono"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="neo-btn-primary w-full mt-2 py-2.5 disabled:opacity-50"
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
