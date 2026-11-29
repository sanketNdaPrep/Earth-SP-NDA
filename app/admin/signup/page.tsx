'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AuthMessage, AuthShell, authHintClass, authInputClass, authLabelClass } from '@/components/auth/auth-shell';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/ui/icons';
import { registerAdmin } from './actions';

export default function AdminSignupPage() {
  const router = useRouter();
  const [signupMode, setSignupMode] = useState<'passcode' | 'approval'>('passcode');

  // Form Fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [about, setAbout] = useState('');
  const [secretPasscode, setSecretPasscode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Password Visibility Toggles
  const [showSecretPasscode, setShowSecretPasscode] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [confirmed, setConfirmed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);

    if (password !== confirmPassword) {
      setMsg({ type: 'error', text: 'Passwords do not match.' });
      return;
    }

    setLoading(true);

    // The server checks the passcode and decides the account status.
    try {
      const data = await registerAdmin({
        mode: signupMode,
        passcode: secretPasscode,
        fullName,
        email,
        phone,
        about,
        password,
      });

      if (!data.ok) {
        setMsg({ type: 'error', text: data.error });
      } else if (data.approved) {
        setMsg({ type: 'success', text: 'Passcode Verified! Account created & activated. Redirecting to login...' });
        setTimeout(() => {
          router.push('/admin/login');
        }, 1500);
      } else {
        setMsg({
          type: 'success',
          text: 'Approval Request Submitted! Your profile is pending Super Admin review. You can log in once approved.',
        });
      }
    } catch {
      setMsg({ type: 'error', text: 'Network error. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  const inputClass = authInputClass;
  const labelClass = authLabelClass;
  const toggleClass =
    'absolute right-3 top-1/2 -translate-y-1/2 rounded-full px-3 py-1 text-xs font-semibold text-gold-300 hover:bg-gold-400/10 focus-visible:outline-2 focus-visible:outline-gold-400';

  return (
    <AuthShell
      wide
      eyebrow="Restricted access // Command center"
      title="Admin registration"
      description="Choose how you want to verify your admin account."
      footer={
        <>
          <Link href="/admin/login" className="hover:text-gold-300 hover:underline">
            Already an admin? Log in
          </Link>
          <Link href="/" className="hover:text-white hover:underline">
            Back to Homepage
          </Link>
        </>
      }
    >
      <div className="space-y-6">
        <div role="group" aria-label="Registration method" className="grid grid-cols-2 border-b border-steel-700">
          {([
            ['passcode', 'Instant, with passcode'],
            ['approval', 'Request approval'],
          ] as const).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              aria-pressed={signupMode === mode}
              onClick={() => {
                setSignupMode(mode);
                setMsg(null);
              }}
              className={`-mb-px border-b-2 px-3 py-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-gold-400 ${
                signupMode === mode ? 'border-gold-400 text-gold-300' : 'border-transparent text-steel-500 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {msg && <AuthMessage kind={msg.type}>{msg.text}</AuthMessage>}

        <form onSubmit={handleSignup} className="space-y-5">
          {signupMode === 'passcode' ? (
            <div className="space-y-2 rounded-tile border border-gold-400/40 bg-gold-400/5 p-4">
              <label htmlFor="admin-passcode" className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-gold-300">
                <Icons.lock className="size-4" aria-hidden />
                Admin security passcode
              </label>
              <div className="relative">
                <input
                  id="admin-passcode"
                  required
                  autoComplete="off"
                  type={showSecretPasscode ? 'text' : 'password'}
                  value={secretPasscode}
                  onChange={(e) => setSecretPasscode(e.target.value)}
                  placeholder="Enter the admin passcode"
                  className={`${inputClass} pr-20`}
                />
                <button type="button" onClick={() => setShowSecretPasscode(!showSecretPasscode)} className={toggleClass} aria-pressed={showSecretPasscode}>
                  {showSecretPasscode ? 'Hide' : 'Show'}
                </button>
              </div>
              <p className={authHintClass}>A correct passcode activates your account right away.</p>
            </div>
          ) : (
            <div className="flex items-start gap-2 rounded-tile border border-steel-700 bg-navy-950 p-4 text-xs text-steel-300">
              <Icons.info className="mt-0.5 size-4 shrink-0 text-gold-300" aria-hidden />
              <p>
                <strong className="text-white">Manual approval:</strong> your account is created as pending. You can log in after an approved admin approves it.
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="admin-name" className={labelClass}>Full name</label>
              <input id="admin-name" required autoComplete="name" type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full name" className={inputClass} />
            </div>
            <div className="space-y-2">
              <label htmlFor="admin-email" className={labelClass}>Email address</label>
              <input id="admin-email" required autoComplete="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@earthspnda.com" className={inputClass} />
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="admin-phone" className={labelClass}>Phone number</label>
            <input id="admin-phone" required autoComplete="tel" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 9876543210" className={inputClass} />
            <p className={authHintClass}>Used only so other admins can reach you.</p>
          </div>

          <div className="space-y-2">
            <label htmlFor="admin-about" className={labelClass}>About you (optional)</label>
            <textarea id="admin-about" rows={2} value={about} onChange={(e) => setAbout(e.target.value)} placeholder="Short introduction" className={inputClass} />
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="admin-password" className={labelClass}>Password</label>
              <div className="relative">
                <input id="admin-password" required minLength={8} autoComplete="new-password" type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" className={`${inputClass} pr-20`} />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className={toggleClass} aria-pressed={showPassword}>
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <p className={authHintClass}>At least 8 characters.</p>
            </div>
            <div className="space-y-2">
              <label htmlFor="admin-confirm" className={labelClass}>Confirm password</label>
              <div className="relative">
                <input id="admin-confirm" required minLength={8} autoComplete="new-password" type={showConfirmPassword ? 'text' : 'password'} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Re-enter password" className={`${inputClass} pr-20`} />
                <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className={toggleClass} aria-pressed={showConfirmPassword}>
                  {showConfirmPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <p className={authHintClass}>Type the same password again.</p>
            </div>
          </div>

          <label htmlFor="admin-confirm-terms" className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-steel-300">
            <input
              id="admin-confirm-terms"
              type="checkbox"
              required
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-gold-400"
            />
            <span>I confirm that I am authorized to manage this portal and that my details above are correct.</span>
          </label>

          <Button type="submit" variant="action" size="lg" disabled={loading} className="w-full">
            <Icons.shield className="size-4" aria-hidden />
            <span>
              {loading
                ? 'Processing registration...'
                : signupMode === 'passcode'
                ? 'Verify passcode and register'
                : 'Submit for approval'}
            </span>
          </Button>
        </form>
      </div>
    </AuthShell>
  );
}
