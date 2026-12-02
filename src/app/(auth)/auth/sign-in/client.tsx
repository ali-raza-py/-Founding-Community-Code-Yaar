"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ChevronRight, Eye, EyeOff } from "lucide-react";

import { createSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase";
import { communityApi } from "@/lib/api/client";
import { validateRedirectDestination } from "@/lib/auth-url";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { AuthHeader } from "@/components/auth/auth-header";
import { Spinner } from "@/components/auth/spinner";
import { AuthAlert } from "@/components/auth/auth-alert";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SignInPageClient({
  initialMessage,
  initialVariant,
  initialRedirectTo,
}: {
  initialMessage?: string;
  initialVariant?: string;
  initialRedirectTo?: string;
}) {
  const router = useRouter();

  const urlMessage = initialMessage;
  const urlVariant = initialVariant;

  const redirectTo = validateRedirectDestination(initialRedirectTo ?? null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

  const supabase = useMemo(() => createSupabaseBrowserClient(), []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const stored = localStorage.getItem("code_yaar_auth_email");
    if (stored) {
      setEmail(stored);
      setRememberMe(true);
    }
  }, []);

  const clearFieldError = (field: "email" | "password") => {
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (next[field]) {
        delete next[field];
        return next;
      }
      return prev;
    });
  };

  const handleSubmit = useCallback(
    async (event: React.FormEvent) => {
      event.preventDefault();
      setError(null);

      let invalid = false;
      const nextErrors: { email?: string; password?: string } = {};

      const emailValue = email.trim();
      if (!emailValue) {
        nextErrors.email = "Please enter your email address.";
        invalid = true;
      } else if (!EMAIL_REGEX.test(emailValue)) {
        nextErrors.email = "Enter a valid email address.";
        invalid = true;
      }

      if (!password) {
        nextErrors.password = "Please enter your password.";
        invalid = true;
      }

      setFieldErrors(nextErrors);
      if (invalid) return;

      if (!isSupabaseConfigured() || !supabase) {
        setError(
          "Authentication is not configured. Please contact the Code Yaar team.",
        );
        return;
      }

      setIsLoading(true);

      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: emailValue,
        password,
      });

      if (signInError || !data?.session?.access_token) {
        setIsLoading(false);
        setError(
          signInError?.message ??
            "Unable to sign in. Please check your email and password.",
        );
        return;
      }

      const accessToken = data.session.access_token;

      let verifiedRole:
        | "super_admin"
        | "admin"
        | "participant"
        | null = null;
      try {
        const result = await communityApi.session(accessToken);
        if (result.ok) {
          verifiedRole = result.data.user.role;
        }
      } catch {
        verifiedRole = null;
      }

      setIsLoading(false);

      if (rememberMe) {
        localStorage.setItem("code_yaar_auth_email", emailValue);
      } else {
        localStorage.removeItem("code_yaar_auth_email");
      }

      const defaultDestination =
        verifiedRole === "super_admin"
          ? "/admin/users"
          : verifiedRole === "admin"
            ? "/admin"
            : "/dashboard";

      const destination = redirectTo ?? defaultDestination;
      void router.push(destination);
    },
    [email, password, rememberMe, router, redirectTo, supabase],
  );

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <AuthHeader
        opposite={{
          href: "/auth/sign-up",
          label: "Create an account",
        }}
      />

      <main
        className={cn(
          "flex-1 flex flex-col items-center justify-center px-6 py-6",
          "min-h-[calc(100vh-4.5rem)]",
        )}
      >
        <div className="mx-auto max-w-[460px] w-full">
          <form
            onSubmit={handleSubmit}
            className="space-y-6"
          >
            <div className="text-center">
              <h1 className="type-display text-ink">
                Welcome back
              </h1>
              <p className="type-body-muted mt-2">
                Sign in to continue your journey with Code Yaar.
              </p>
            </div>

            {urlMessage && (
              <div
                role="alert"
                className={cn(
                  "inline-flex w-full items-center gap-3 rounded-lg border p-3 text-sm leading-relaxed mb-6",
                  urlVariant === "success"
                    ? "border-emerald/30 bg-emerald-soft text-emerald-900"
                    : "border-danger/30 bg-danger-soft text-danger",
                )}
              >
                {urlVariant === "success" ? (
                  <span className="size-5 shrink-0 text-emerald" aria-hidden="true">
                    ✓
                  </span>
                ) : (
                  <span className="size-5 shrink-0 text-danger" aria-hidden="true">
                    !
                  </span>
                )}
                <span>{urlMessage}</span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-lg border border-danger/30 bg-danger-soft p-3.5 text-sm text-danger"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <Field
                label="Email address"
                required
                error={fieldErrors.email}
                hint="We'll never share your address."
              >
                <Input
                  id="sign-in-email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.currentTarget.value);
                    clearFieldError("email");
                  }}
                  required
                  autoComplete="email"
                  autoCapitalize="none"
                  disabled={isLoading}
                  className="h-13 pr-10"
                />
                {fieldErrors.email && (
                  <p className="text-[0.8125rem] text-danger font-medium" role="alert">
                    {fieldErrors.email}
                  </p>
                )}
              </Field>
            </div>

            <div>
              <Field label="Password" required error={fieldErrors.password}>
                <div className="relative">
                  <Input
                    id="sign-in-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(event) => {
                      setPassword(event.currentTarget.value);
                      clearFieldError("password");
                    }}
                    required
                    autoComplete="current-password"
                    disabled={isLoading}
                    className="h-13 pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((current) => !current)}
                    disabled={isLoading}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-ink-muted disabled:opacity-50 hover:text-emerald focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald rounded-md transition-colors"
                  >
                    {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="text-[0.8125rem] text-danger font-medium" role="alert">
                    {fieldErrors.password}
                  </p>
                )}
              </Field>
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer select-none text-sm disabled:opacity-50">
                <input
                  id="remember-me"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.currentTarget.checked)}
                  disabled={isLoading}
                  className="rounded border-line text-emerald focus-visible:ring-emerald shrink-0 mt-[1px]"
                />
                Remember me
              </label>
              <Link
                href="/auth/forgot-password"
                className="type-small text-emerald hover:underline font-medium transition-colors"
              >
                Forgot password?
              </Link>
            </div>

            <Button type="submit" disabled={isLoading} className="w-full h-13">
              {isLoading ? (
                <>
                  <Spinner className="mr-2 size-3" /> Signing in…
                </>
              ) : (
                <>
                  Sign in <ChevronRight className="size-4 ml-1" />
                </>
              )}
            </Button>

            <p className="mt-8 text-center type-body text-ink-muted">
              Don&rsquo;t have an account?{" "}
              <Link
                href="/auth/sign-up"
                className="text-emerald hover:underline font-medium transition-colors"
              >
                Create one
              </Link>
              .
            </p>
          </form>
        </div>
      </main>
    </div>
  );
}
