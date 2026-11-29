"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthMessage, AuthShell, authInputClass, authLabelClass } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { PasswordField } from "@/components/ui/password-field";
import { Select } from "@/components/ui/select";
import { supabase } from "@/lib/supabaseClient";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [targetExam, setTargetExam] = React.useState("NDA");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    // Checked here, before anything is sent, so a typing slip never creates an account with a password nobody knows.
    if (password !== confirm) {
      setError("The two passwords do not match. Type the same password in both boxes.");
      return;
    }
    setLoading(true);

    const { error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          target_exam: targetExam,
        },
      },
    });

    if (signUpError) {
      setError(signUpError.message);
      setLoading(false);
      return;
    }

    // The profile row is created by a database trigger from the sign-up data above.

    router.push("/dashboard");
    router.refresh();
  };

  return (
    <AuthShell
      eyebrow="New cadet"
      title="Cadet registration"
      description="Create your account to unlock interactive mock series."
      footer={
        <>
          <span>
            Already registered?{" "}
            <Link href="/login" className="font-semibold text-gold-300 underline underline-offset-4">
              Sign In Here
            </Link>
          </span>
          <Link href="/" className="hover:text-white hover:underline">
            Back to Homepage
          </Link>
        </>
      }
    >
      <form onSubmit={handleRegister} className="space-y-5">
        {error && <AuthMessage kind="error">{error}</AuthMessage>}
        <div className="space-y-2">
          <label htmlFor="reg-name" className={authLabelClass}>Full Name</label>
          <input id="reg-name" autoComplete="name" type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Sanket Kumar" className={authInputClass} />
        </div>
        <div className="space-y-2">
          <label htmlFor="reg-email" className={authLabelClass}>Email Address</label>
          <input id="reg-email" autoComplete="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="cadet@earthspnda.com" className={authInputClass} />
        </div>
        <div className="space-y-2">
          <label htmlFor="reg-exam" className={authLabelClass}>Target Entry Scheme</label>
          <Select id="reg-exam" value={targetExam} onChange={(e) => setTargetExam(e.target.value)}>
            <option value="NDA">NDA / NA Entrance Exam</option>
            <option value="CDS">CDS Combined Defence Services</option>
            <option value="AFCAT">AFCAT Air Force Common Admission Test</option>
          </Select>
        </div>
        <div className="space-y-2">
          <label htmlFor="reg-password" className={authLabelClass}>Password</label>
          <PasswordField id="reg-password" required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
        </div>
        <div className="space-y-2">
          <label htmlFor="reg-confirm" className={authLabelClass}>Confirm Password</label>
          <PasswordField id="reg-confirm" required autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="••••••••" aria-invalid={confirm.length > 0 && confirm !== password} />
        </div>
        <Button type="submit" variant="action" size="lg" className="w-full" disabled={loading}>
          {loading ? "Creating Account..." : "Register Cadet Profile"}
        </Button>
      </form>
    </AuthShell>
  );
}
