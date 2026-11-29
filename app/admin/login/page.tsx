"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthMessage, AuthShell, authInputClass, authLabelClass } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Icons } from "@/components/ui/icons";
import { getAdminStatus } from "@/lib/adminAuth";
import { supabase } from "@/lib/supabaseClient";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError) {
        setError(authError.message);
        setLoading(false);
        return;
      }

      if (data.user) {
        // Admin status is stored in app_metadata, which only the server can write
        const status = getAdminStatus(data.user);

        if (status !== "approved") {
          setError(
            status === "pending"
              ? "Your admin request is waiting for approval. You can log in once it is approved."
              : "Access Denied: Authorized Admin credentials required."
          );
          await supabase.auth.signOut();
          setLoading(false);
          return;
        }

        router.push("/admin");
        router.refresh();
      }
    } catch {
      setError("System error during login execution.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Restricted access // Command center"
      title="Admin portal"
      description="Authenticate using authorized administrator credentials."
      footer={
        <>
          <Link href="/login" className="hover:text-gold-300 hover:underline">
            Switch to Cadet Login
          </Link>
          <Link href="/" className="hover:text-white hover:underline">
            Back to Homepage
          </Link>
        </>
      }
    >
      <form onSubmit={handleAdminLogin} className="space-y-5">
        {error && <AuthMessage kind="error">{error}</AuthMessage>}

        <div className="space-y-2">
          <label htmlFor="admin-login-email" className={authLabelClass}>
            Admin email
          </label>
          <input
            id="admin-login-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@earthspnda.com"
            className={authInputClass}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="admin-login-password" className={authLabelClass}>
            Security password
          </label>
          <input
            id="admin-login-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••••••"
            className={authInputClass}
          />
        </div>

        <Button type="submit" variant="action" size="lg" disabled={loading} className="w-full">
          {loading ? (
            <span>Authenticating...</span>
          ) : (
            <>
              <Icons.shield className="size-4" />
              <span>Access Admin Suite</span>
            </>
          )}
        </Button>

        <p className="text-center text-xs text-steel-300">
          New administrator?{" "}
          <Link href="/admin/signup" className="font-semibold text-gold-300 underline underline-offset-4">
            Register for admin access
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
