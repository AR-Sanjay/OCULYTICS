import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Eye, Lock, Microscope, ShieldCheck, Stethoscope, X } from 'lucide-react';
import { useAuth, type UserRole } from '../context/AuthContext.tsx';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: () => void;
}

const DEMO_ROLES: Array<{
  role: UserRole;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
}> = [
  {
    role: 'ophthalmologist',
    title: 'Ophthalmologist Workspace',
    subtitle: 'Full patient records, Detect scan review, Copilot drafting, Track & Reach triage',
    icon: <Stethoscope className="w-4 h-4 text-cyan-400" />,
  },
  {
    role: 'researcher',
    title: 'Vision Researcher Workspace',
    subtitle: 'De-identified cohorts, literature laboratory, Gemini synthesis & comparisons',
    icon: <Microscope className="w-4 h-4 text-teal-400" />,
  },
  {
    role: 'administrator',
    title: 'Clinical Administrator Workspace',
    subtitle: 'Role governance, immutable audit logs, public inquiries & full clinic overview',
    icon: <ShieldCheck className="w-4 h-4 text-cyan-300" />,
  },
];

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  onClose,
  onAuthenticated,
}) => {
  const { signInDemo, signInGoogle } = useAuth();
  const [busyRole, setBusyRole] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleDemo = async (role: UserRole) => {
    setBusyRole(role);
    setError(null);
    try {
      await signInDemo(role);
      onClose();
      onAuthenticated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start demo session.');
    } finally {
      setBusyRole(null);
    }
  };

  const handleGoogle = async () => {
    setBusyRole('google');
    setError(null);
    try {
      await signInGoogle();
      onClose();
      onAuthenticated();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Google sign-in popup was closed or unavailable.',
      );
    } finally {
      setBusyRole(null);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.2 }}
            className="relative w-full max-w-lg rounded-2xl border border-slate-800 bg-[#0b101d] p-6 sm:p-7 shadow-2xl space-y-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono text-cyan-400 mb-1">
                  <Eye className="w-3.5 h-3.5" />
                  <span>OCULYTICS WORKSPACE ACCESS</span>
                </div>
                <h2 className="font-display text-xl font-bold text-white">
                  Enter Clinical & Research Platform
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Choose a demonstration perspective backed by persistent PostgreSQL synthetic
                  records, or sign in with Google.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close authentication modal"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
                {error}
              </div>
            )}

            <div className="space-y-2.5">
              <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider">
                Interactive Demonstration Roles (Synthetic Data)
              </div>
              {DEMO_ROLES.map((item) => (
                <button
                  key={item.role}
                  type="button"
                  disabled={busyRole !== null}
                  onClick={() => handleDemo(item.role)}
                  className="w-full text-left rounded-xl border border-slate-800 hover:border-cyan-500/60 bg-slate-950/70 hover:bg-slate-900/80 p-4 flex items-start gap-3.5 transition-colors disabled:opacity-50"
                >
                  <div className="p-2 rounded-lg border border-slate-800 bg-[#0b101d] shrink-0">
                    {item.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-white flex items-center justify-between">
                      <span>{item.title}</span>
                      {busyRole === item.role && (
                        <span className="font-mono text-[11px] text-cyan-300">
                          Connecting...
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5 leading-snug">
                      {item.subtitle}
                    </p>
                  </div>
                </button>
              ))}
            </div>

            <div className="border-t border-slate-800 pt-4 space-y-3">
              <button
                type="button"
                disabled={busyRole !== null}
                onClick={handleGoogle}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-700 hover:border-cyan-400/60 bg-slate-900/70 text-xs font-semibold text-white inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                <Lock className="w-3.5 h-3.5 text-cyan-400" />
                {busyRole === 'google'
                  ? 'Completing Google Sign-In...'
                  : 'Sign In with Google (Firebase Auth)'}
              </button>
              <p className="text-[11px] text-slate-500 text-center">
                Tokens remain in memory only. All demonstration patient histories are synthetic.
              </p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
