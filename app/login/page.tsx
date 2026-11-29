"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthMessage, AuthShell, authInputClass, authLabelClass } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { PasswordField } from "@/components/ui/password-field";
import { supabase } from "@/lib/supabaseClient";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  };

  return (
    <AuthShell
      eyebrow="Cadet access"
      title="Cadet login"
      description="Enter your credentials to access your NDA study portal."
      footer={
        <>
          <span>
            Don&apos;t have an account?{" "}
            <Link href="/register" className="font-semibold text-gold-300 underline underline-offset-4">
              Register Candidate Profile
            </Link>
          </span>
          <Link href="/" className="hover:text-white hover:underline">
            Back to Homepage
          </Link>
        </>
      }
    >
      <form onSubmit={handleLogin} className="space-y-5">
        {error && <AuthMessage kind="error">{error}</AuthMessage>}
        <div className="space-y-2">
          <label htmlFor="login-email" className={authLabelClass}>Email Address</label>
          <input
            id="login-email"
            autoComplete="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="cadet@earthspnda.com"
            className={authInputClass}
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="login-password" className={authLabelClass}>Password</label>
          <PasswordField id="login-password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
        </div>
        <Button type="submit" variant="action" size="lg" className="w-full" disabled={loading}>
          {loading ? "Authenticating..." : "Sign In"}
        </Button>
      </form>
    </AuthShell>
  );
}
