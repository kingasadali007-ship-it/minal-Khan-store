import React, { useState } from 'react';
import { Lock, Mail, User, Shield, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastProvider';
import { BrandLogo } from '../components/BrandLogo';

interface AuthPageProps {
  setCurrentView: (view: string) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ setCurrentView }) => {
  const { signInWithGoogle, loginWithEmail, signUpWithEmail } = useAuth();
  const { showToast } = useToast();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === 'login') {
        await loginWithEmail(email.trim(), password);
        showToast('Signed in successfully!', 'success');
      } else {
        await signUpWithEmail(email.trim(), password, name.trim() || 'Customer');
        showToast('Account created successfully!', 'success');
      }
      setCurrentView('account');
    } catch (err: any) {
      showToast(err?.message || 'Authentication failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    try {
      await signInWithGoogle();
      showToast('Signed in with Google!', 'success');
      setCurrentView('account');
    } catch (err: any) {
      showToast(err?.message || 'Google sign-in failed.', 'error');
    }
  };

  return (
    <div className="bg-[#FFF5F8] min-h-[80vh] flex items-center justify-center px-4 py-14">
      <div className="w-full max-w-md bg-white rounded-2xl border border-[#FCE4EC] overflow-hidden shadow-xl">
        <div className="bg-gradient-to-br from-[#FFF5F8] to-[#FCE4EC] p-7 text-center space-y-3 border-b border-[#FCE4EC]">
          <div className="flex justify-center">
            <BrandLogo variant="dark" size="md" showWordmark />
          </div>
          <p className="text-xs text-[#4A4A4A]">
            {mode === 'login' ? 'Sign in to view your saved gifts & orders' : 'Create your MINAL KHAN customer account'}
          </p>
        </div>

        <div className="p-7 space-y-5">
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {mode === 'signup' && (
              <div>
                <label className="block font-semibold text-stone-700 mb-1">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-[#FFF5F8] border border-[#FCE4EC] outline-none focus:border-[#E85D88]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block font-semibold text-stone-700 mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-[#FFF5F8] border border-[#FCE4EC] outline-none focus:border-[#E85D88]"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-[#FFF5F8] border border-[#FCE4EC] outline-none focus:border-[#E85D88]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-gold-shimmer w-full py-3 rounded-lg text-xs font-bold uppercase tracking-[0.14em] flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              <span>{loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="relative text-center text-[11px] text-stone-400">
            <span className="bg-white px-3 relative z-10">or</span>
            <div className="absolute inset-x-0 top-1/2 h-px bg-[#FCE4EC]" />
          </div>

          <button
            type="button"
            onClick={handleGoogle}
            className="w-full py-2.5 rounded-lg border border-[#FCE4EC] hover:border-[#E85D88] text-xs font-semibold text-[#1F1F1F] cursor-pointer transition-colors"
          >
            Continue with Google
          </button>

          <div className="flex items-center justify-between pt-2 text-xs">
            <button
              type="button"
              onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
              className="text-[#D94A77] font-semibold hover:text-[#1F1F1F] cursor-pointer"
            >
              {mode === 'login' ? 'Need an account? Sign up' : 'Already have an account? Sign in'}
            </button>
            <button
              type="button"
              onClick={() => setCurrentView('admin')}
              className="inline-flex items-center gap-1 text-stone-500 hover:text-[#1F1F1F] cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5 text-[#E85D88]" />
              <span>Admin</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
