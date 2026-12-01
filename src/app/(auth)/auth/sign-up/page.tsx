"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Mail, RefreshCw } from "lucide-react";

import { createSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { AuthLayout } from "@/components/auth/auth-layout";
import { AuthLogo } from "@/components/auth/auth-logo";
import { BrandVisual } from "@/components/auth/brand-visual";
import { Spinner } from "@/components/auth/spinner";
import { AuthAlert } from "@/components/auth/auth-alert";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const STRENGTH_LABELS = ["Too weak", "Weak", "Fair", "Good", "Strong"] as const;

function passwordStrength(value: string) {
  let score = 0;
  if (value.length >= 8) score += 1;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;

  return {
    score: Math.min(score, 4),
    label: STRENGTH_LABELS[Math.min(score, 4)],
    color:
      score <= 1 ? "text-danger" : score === 2 ? "text-ink-muted" : "text-emerald",
  };
}

type FormField = "fullName" | "email" | "password" | "confirmPassword" | "terms";

export default function SignUpPage() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [terms, setTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [emailConfirmationSent, setEmailConfirmationSent] = useState(false);
  const [resendStatus, setResendStatus] = useState<
    "idle" | "sending" | "sent" | "error"
  >("idle");
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [resendCooldownUntil, setResendCooldownUntil] = useState(0);
  const [tick, setTick] = useState(0);

  const RESEND_COOLDOWN_MS = 60_000;

  const [fieldErrors, setFieldErrors] = useState<Record<FormField, string>>({
    fullName: undefined as unknown as string,
    email: undefined as unknown as string,
    password: undefined as unknown as string,
    confirmPassword: undefined as unknown as string,
    terms: undefined as unknown as string,
  });

  // Stable Supabase client reference — created once, not on every render.
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);

  const strength = useMemo(() => passwordStrength(password), [password]);

  const clearFieldError = (field: FormField) => {
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (next[field]) {
        delete next[field];
        return next;
      }
      return prev;
    });
  };

  const validate = (): boolean => {
    const next: Record<FormField, string> = {
      fullName: undefined as unknown as string,
      email: undefined as unknown as string,
      password: undefined as unknown as string,
      confirmPassword: undefined as unknown as string,
      terms: undefined as unknown as string,
    };
    let invalid = false;

    const name = fullName.trim();
    if (!name) {
      next.fullName = "Please enter your full name.";
      invalid = true;
    } else if (name.length < 2 || name.length > 100) {
      next.fullName =
        name.length > 100
          ? "Please keep your name under 100 characters."
          : "Please enter your full name.";
      invalid = true;
    }

    const emailValue = email.trim();
    if (!emailValue) {
      next.email = "Please enter your email address.";
      invalid = true;
    } else if (!EMAIL_REGEX.test(emailValue)) {
      next.email = "Enter a valid email address.";
      invalid = true;
    }

    if (!password) {
      next.password = "Please choose a password.";
      invalid = true;
    } else if (password.length < 8) {
      next.password = "Please use at least 8 characters.";
      invalid = true;
    }

    if (password !== confirmPassword) {
      next.confirmPassword = "Passwords do not match.";
      invalid = true;
    }

    if (!terms) {
      next.terms = "Please accept the terms and conditions.";
      invalid = true;
    }

    setFieldErrors(next);
    return !invalid;
  };

  // Tick every second while the resend cooldown is active so the countdown
  // shown to the user stays current.
  useEffect(() => {
    if (resendCooldownUntil === 0) return;
    const id = setInterval(() => setTick(Date.now()), 1000);
    return () => clearInterval(id);
  }, [resendCooldownUntil]);

  const secondsRemaining = resendCooldownUntil > 0
    ? Math.max(0, Math.ceil((resendCooldownUntil - tick) / 1000))
    : 0;

  const canResend = secondsRemaining === 0 && resendStatus !== "sending";

  const handleResend = useCallback(async () => {
    if (!isSupabaseConfigured() || !supabase || !canResend) return;

    setResendStatus("sending");
    setResendMessage(null);

    try {
      const { error: resendError } = await supabase.auth.resend({
        email: email.trim(),
        type: "signup",
      });

      if (resendError) {
        setResendStatus("error");
        setResendMessage(
          resendError.message ?? "Unable to resend the verification email.",
        );
        return;
      }

      setResendStatus("sent");
      setResendCooldownUntil(Date.now() + RESEND_COOLDOWN_MS);
      setResendMessage("A new verification link has been sent to your inbox.");
    } catch {
      setResendStatus("error");
      setResendMessage(
        "Unable to resend the verification email. Please try again.",
      );
    }
  }, [email, supabase, canResend]);

  const handleSubmit = useCallback(
    async (event: React.FormEvent) => {
      event.preventDefault();
      setError(null);

      if (!validate()) return;

      if (!isSupabaseConfigured() || !supabase) {
        setError(
          "Authentication is not configured. Please contact the Code Yaar team.",
        );
        return;
      }

      setIsLoading(true);

      try {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
            },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });

        setIsLoading(false);

        if (signUpError) {
          // Show the actual Supabase error so users know what went wrong
          // (e.g., email already registered, weak password, etc.)
          setError(signUpError.message);
          return;
        }

        if (data?.user) {
          // When email confirmations are disabled the account is signed in
          // immediately — otherwise show the confirmation screen.
          if (data.session) {
            void router.replace("/dashboard");
            return;
          }
          setEmailConfirmationSent(true);
        }
      } catch (err) {
        setIsLoading(false);
        // Surface the underlying error instead of a generic message
        setError(
          err instanceof Error
            ? err.message
            : "Unable to create account. Please try again.",
        );
      }
    },
    [email, password, confirmPassword, fullName, terms, validate, router, supabase],
  );

  if (!isSupabaseConfigured()) {
    return (
      <AuthLayout
        brand={
          <div className="flex flex-col items-center gap-6 lg:gap-10 text-center">
            <AuthLogo />
            <h2 className="type-display text-ink text-[clamp(1.75rem,4.5vw,3rem)]">
              Authentication Not Configured
            </h2>
            <p className="type-body-muted max-w-[24rem]">
              Supabase Auth is not configured on this site. Please contact the Code Yaar team.
            </p>
          </div>
        }
        form={
          <div className="text-center py-8">
            <p className="type-body text-ink-muted">
              Contact the Code Yaar team to resolve this issue.
            </p>
          </div>
        }
      />
    );
  }

  if (emailConfirmationSent) {
    return (
      <AuthLayout
        brand={
          <div className="flex flex-col items-center gap-6 lg:gap-10 text-center">
            <AuthLogo />
            <h1 className="type-display text-ink">Check your inbox</h1>
            <p className="type-body-muted max-w-[22rem]">
              We&rsquo;ve sent a verification link to your email address. Verify your email to activate your Code Yaar account.
            </p>
            <p className="type-caption text-ink-subtle mt-2">{email}</p>
          </div>
        }
        form={
          <div className="flex flex-col items-center justify-center text-center space-y-4 pt-6">
            {resendStatus === "sent" && secondsRemaining > 0 ? (
              <div className="rounded-lg border border-emerald/30 bg-emerald-soft p-4 text-emerald-900">
                <p className="text-sm font-medium">{resendMessage}</p>
              </div>
            ) : resendStatus === "error" ? (
              <AuthAlert>{resendMessage}</AuthAlert>
            ) : null}

            <Button
              disabled={!canResend}
              onClick={handleResend}
              className="w-full sm:w-[22rem]"
            >
              {resendStatus === "sending" ? (
                <>
                  <Spinner className="mr-2 size-3" /> Sending…
                </>
              ) : secondsRemaining > 0 ? (
                <>
                  <RefreshCw className="mr-2 size-4" />
                  Resend in {secondsRemaining}s
                </>
              ) : (
                <>
                  <Mail className="mr-2 size-4" /> Resend verification email
                </>
              )}
            </Button>

            <p className="mt-8 text-center type-body text-ink-muted">
              Already verified?{" "}
              <Link
                href="/auth/sign-in"
                className="text-emerald hover:underline font-medium"
              >
                Go to sign in
              </Link>
              .
            </p>
          </div>
        }
      />
    );
  }

  return (
    <AuthLayout
      brand={
        <div className="flex flex-col items-center gap-6 lg:gap-10 text-center">
          <AuthLogo />
          <h2 className="type-display text-ink text-[clamp(1.75rem,4.5vw,3rem)]">
            Join the Community
          </h2>
          <p className="type-body-muted max-w-[24rem]">
            Create your account and become part of the Code Yaar community.
          </p>
          <BrandVisual className="mt-4 lg:mt-0 w-full max-w-[26rem]" />
          <p className="type-small text-ink-subtle mt-6 lg:mt-0">
            Think. Build. Evolve.
          </p>
        </div>
      }
      form={
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <h1 className="type-display text-ink">Join the Community</h1>
            <p className="type-body-muted mt-2">
              Create your account and become part of the Code Yaar community.
            </p>
          </div>

          <Field label="Full name" required error={fieldErrors.fullName}>
            <Input
              id="sign-up-full-name"
              type="text"
              placeholder="Jane Smith"
              value={fullName}
              onChange={(event) => {
                setFullName(event.currentTarget.value);
                clearFieldError("fullName");
              }}
              required
              autoComplete="name"
              disabled={isLoading}
              className="h-13"
            />
          </Field>

          <Field label="Email address" required error={fieldErrors.email}>
            <Input
              id="sign-up-email"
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
              className="h-13"
            />
          </Field>

          <Field label="Password" required error={fieldErrors.password}>
            <div className="relative">
              <Input
                id="sign-up-password"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(event) => {
                  setPassword(event.currentTarget.value);
                  clearFieldError("password");
                }}
                required
                autoComplete="new-password"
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
            <div className="mt-2 flex h-4 items-center gap-1">
              <span
                className="flex-1 h-[2px] rounded-full overflow-hidden"
                aria-hidden="true"
              >
                {[0, 1, 2, 3].map((index) => (
                  <span
                    key={index}
                    className={`inline-block h-full w-1/4 ${
                      index < strength.score
                        ? strength.color
                        : "border border-line bg-transparent"
                    }`}
                  />
                ))}
              </span>
            </div>
            <p className={`mt-1 type-caption font-medium ${strength.color}`}>
              {strength.label}
            </p>
          </Field>

          <Field label="Confirm password" required error={fieldErrors.confirmPassword}>
            <div className="relative">
              <Input
                id="sign-up-confirm-password"
                type={showConfirmPassword ? "text" : "password"}
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(event) => {
                  setConfirmPassword(event.currentTarget.value);
                  clearFieldError("confirmPassword");
                }}
                required
                autoComplete="new-password"
                disabled={isLoading}
                className="h-13 pr-12"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((current) => !current)}
                disabled={isLoading}
                aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-ink-muted disabled:opacity-50 hover:text-emerald focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald rounded-md transition-colors"
              >
                {showConfirmPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
              </button>
            </div>
          </Field>

          <div className="flex items-start gap-2">
            <input
              id="terms"
              type="checkbox"
              checked={terms}
              onChange={(event) => {
                setTerms(event.currentTarget.checked);
                clearFieldError("terms");
              }}
              required
              disabled={isLoading}
              className="rounded border-line text-emerald focus-visible:ring-emerald mt-[3px] shrink-0"
            />
            <label htmlFor="terms" className="text-sm leading-relaxed cursor-pointer text-ink disabled:opacity-50">
              I agree to the{" "}
              <Link
                href="/privacy"
                className="text-emerald hover:underline font-medium"
              >
                Terms &amp; Conditions
              </Link>
              .
            </label>
          </div>

          {error && <AuthAlert>{error}</AuthAlert>}

          <Button
            type="submit"
            disabled={isLoading || !terms}
            className="w-full h-13"
          >
            {isLoading ? (
              <>
                <Spinner className="mr-2 size-3" /> Creating account…
              </>
            ) : (
              <>
                Create Account
              </>
            )}
          </Button>

          <p className="mt-8 text-center type-body text-ink-muted">
            Already have an account?{" "}
            <Link
              href="/auth/sign-in"
              className="text-emerald hover:underline font-medium"
            >
              Sign in
            </Link>
            .
          </p>
        </form>
      }
    />
  );
}
