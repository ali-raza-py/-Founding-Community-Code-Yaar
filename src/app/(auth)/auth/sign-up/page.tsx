"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  Code,
  Code2,
  Eye,
  EyeOff,
  GitBranch,
  Mail,
  RefreshCw,
  Users,
} from "lucide-react";

import { createSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { AuthLayout } from "@/components/auth/auth-layout";
import { AuthLogo } from "@/components/auth/auth-logo";
import { BrandVisual } from "@/components/auth/brand-visual";
import { Spinner } from "@/components/auth/spinner";
import { cn } from "@/lib/utils";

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

const fieldVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0 },
};

const PASSWORD_REQUIREMENTS = [
  { id: "length", label: "At least 8 characters", test: (value: string) => value.length >= 8 },
  { id: "lowercase", label: "One lowercase letter", test: (value: string) => /[a-z]/.test(value) },
  { id: "uppercase", label: "One uppercase letter", test: (value: string) => /[A-Z]/.test(value) },
  { id: "digit", label: "One number", test: (value: string) => /\d/.test(value) },
  { id: "symbol", label: "One special character", test: (value: string) => /[^A-Za-z0-9]/.test(value) },
] as const;

const FLOAT_ICONS = [
  { icon: Code, label: "Write code" },
  { icon: Users, label: "Community" },
  { icon: Code2, label: "Build" },
  { icon: GitBranch, label: "Collaborate" },
  { icon: Mail, label: "Learn" },
] as const;

function FloatingIcons() {
  const prefersReduced = useReducedMotion();
  return (
    <div className="flex flex-wrap justify-center gap-3 md:gap-5">
      {FLOAT_ICONS.map(({ icon: Icon, label }, index) => {
        const delay = (index * 0.75) % 4;
        return (
          <motion.span
            key={label}
            className="relative size-9 rounded-xl border border-line bg-surface p-1.5 text-emerald shadow-sm"
            animate={prefersReduced ? {} : { y: [0, -12, 0] }}
            transition={{
              duration: 7,
              repeat: Infinity,
              ease: "easeInOut",
              delay,
            }}
            aria-label={label}
          >
            <Icon className="size-5 mx-auto" />
          </motion.span>
        );
      })}
    </div>
  );
}

export default function SignUpPage() {
  const router = useRouter();
  const prefersReduced = useReducedMotion();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [terms, setTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setConfirmRevealed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [emailConfirmationSent, setEmailConfirmationSent] = useState(false);
  const [resendStatus, setResendStatus] = useState<
    "idle" | "sending" | "sent" | "error"
  >("idle");
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [resendCooldownUntil, setResendCooldownUntil] = useState(0);
  const [tick, setTick] = useState(0);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [confirmFocused, setConfirmFocused] = useState(false);

  const RESEND_COOLDOWN_MS = 60_000;

  const [fieldErrors, setFieldErrors] = useState<Record<FormField, string>>({
    fullName: undefined as unknown as string,
    email: undefined as unknown as string,
    password: undefined as unknown as string,
    confirmPassword: undefined as unknown as string,
    terms: undefined as unknown as string,
  });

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
          setError(signUpError.message);
          return;
        }

        if (data?.user) {
          if (data.session) {
            void router.replace("/dashboard");
            return;
          }
          setEmailConfirmationSent(true);
        }
      } catch (err) {
        setIsLoading(false);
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
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.5, type: "spring", stiffness: 300, damping: 30 }}
              className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-soft text-emerald"
              aria-hidden="true"
            >
              <Mail className="h-7 w-7" />
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="mt-6 type-display text-ink"
            >
              Check your inbox
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="type-body-muted max-w-[22rem] text-center"
            >
              We&rsquo;ve sent a verification link to your email address. Verify your email to activate your Code Yaar account.
            </motion.p>
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="mt-2 type-caption text-ink-subtle text-center"
            >
              {email}
            </motion.p>
          </div>
        }
        form={
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="flex flex-col items-center justify-center text-center space-y-4 pt-6"
          >
            {resendStatus === "sent" && secondsRemaining > 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-lg border border-emerald/30 bg-emerald-soft p-4 text-emerald-900"
              >
                <p className="text-sm font-medium">{resendMessage}</p>
              </motion.div>
            ) : resendStatus === "error" ? (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-lg border border-danger/30 bg-danger-soft p-4 text-danger"
              >
                <p className="text-sm font-medium">{resendMessage}</p>
              </motion.div>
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

            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.2 }}
              className="mt-8 text-center type-body text-ink-muted"
            >
              Already verified?{" "}
              <Link
                href="/auth/sign-in"
                className="text-emerald hover:underline font-medium"
              >
                Go to sign in
              </Link>
              .
            </motion.p>
          </motion.div>
        }
      />
    );
  }

  return (
    <AuthLayout
      brand={
        <div className="flex flex-col items-center gap-8 lg:gap-12 text-center">
          <motion.div
            initial={prefersReduced ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7 }}
            className="mb-2"
          >
            <AuthLogo />
          </motion.div>
          <motion.h2
            initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="type-display text-ink text-[clamp(1.75rem,4.5vw,3rem)]"
          >
            Build your journey with us.
          </motion.h2>
          <motion.p
            initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="type-body-muted max-w-[26rem]"
          >
            Learn, collaborate, create and grow alongside a community of aspiring developers.
          </motion.p>
          <motion.div
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.32 }}
            className="mt-4"
          >
            <BrandVisual className="w-full max-w-[30rem]" />
          </motion.div>
          <FloatingIcons />
          <motion.p
            initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.42 }}
            className="mt-4 type-small text-ink-subtle font-medium tracking-widest"
          >
            Think. Build. Evolve.
          </motion.p>
        </div>
      }
      form={
        <motion.form
          initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          onSubmit={handleSubmit}
          className="space-y-6"
        >
          <div className="text-center">
            <motion.h1
              initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.05 }}
              className="type-display text-ink"
            >
              Create your account
            </motion.h1>
            <motion.p
              initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.12 }}
              className="type-body-muted mt-2"
            >
              Your next chapter in technology starts here.
            </motion.p>
          </div>

          {error && (
            <motion.div
              initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              role="alert"
              className="flex items-start gap-3 rounded-lg border border-danger/30 bg-danger-soft p-3.5 text-sm text-danger"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
              <span>{error}</span>
            </motion.div>
          )}

          <StaggerContainer once={false} reduced={prefersReduced}>
            <StaggerItem>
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
                {fieldErrors.fullName && (
                  <p className="text-[0.8125rem] text-danger font-medium" role="alert">
                    {fieldErrors.fullName}
                  </p>
                )}
              </Field>
            </StaggerItem>

            <StaggerItem>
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
                {fieldErrors.email && (
                  <p className="text-[0.8125rem] text-danger font-medium" role="alert">
                    {fieldErrors.email}
                  </p>
                )}
              </Field>
            </StaggerItem>

            <StaggerItem>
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
                    onFocus={() => setPasswordFocused(true)}
                    onBlur={() => setPasswordFocused(false)}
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
                {(passwordFocused || password.length > 0) && (
                  <div className="mt-3 space-y-2">
                    <div className="mt-1 flex h-3.5 items-center gap-1">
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
                    <motion.p
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2 }}
                      className={`mt-1 type-caption font-medium ${strength.color}`}
                    >
                      {strength.label}
                    </motion.p>
                    <div className="space-y-1">
                      {PASSWORD_REQUIREMENTS.map(({ id, label, test }) => {
                        const met = test(password);
                        return (
                          <motion.div
                            key={id}
                            initial={{ opacity: 0, x: -6 }}
                            animate={{ opacity: met ? 1 : 0.5, x: 0 }}
                            transition={{ duration: 0.18 }}
                            className="flex items-center gap-2"
                          >
                            <span
                              className={cn(
                                "shrink-0 size-4 rounded-full flex items-center justify-center font-mono text-[0.65rem] font-bold",
                                met
                                  ? "bg-emerald text-white"
                                  : "border border-line bg-transparent text-ink-muted",
                              )}
                              aria-hidden="true"
                            >
                              {met ? "✓" : ""}
                            </span>
                            <span
                              className={cn(
                                "text-[0.75rem] leading-none",
                                met ? "text-emerald-900 font-medium" : "text-ink-muted",
                              )}
                            >
                              {label}
                            </span>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                )}
                {fieldErrors.password && (
                  <p className="text-[0.8125rem] text-danger font-medium" role="alert">
                    {fieldErrors.password}
                  </p>
                )}
              </Field>
            </StaggerItem>

            <StaggerItem>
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
                    onFocus={() => setConfirmFocused(true)}
                    onBlur={() => setConfirmFocused(false)}
                    required
                    autoComplete="new-password"
                    disabled={isLoading}
                    className="h-13 pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setConfirmRevealed((current) => !current)}
                    disabled={isLoading}
                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-ink-muted disabled:opacity-50 hover:text-emerald focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald rounded-md transition-colors"
                  >
                    {showConfirmPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                  </button>
                </div>
                {(confirmFocused || confirmPassword.length > 0) && password.length > 0 && (
                  <motion.p
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className={`mt-1 type-caption font-medium ${
                      password === confirmPassword ? "text-emerald" : "text-ink-muted"
                    }`}
                  >
                    {password === confirmPassword ? "Passwords match" : "Passwords do not match"}
                  </motion.p>
                )}
                {fieldErrors.confirmPassword && (
                  <p className="text-[0.8125rem] text-danger font-medium" role="alert">
                    {fieldErrors.confirmPassword}
                  </p>
                )}
              </Field>
            </StaggerItem>

            <StaggerItem>
              <div className="flex items-start gap-2.5">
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
                <label htmlFor="terms" className="text-sm leading-relaxed cursor-pointer text-ink disabled:opacity-50 select-none">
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
              {fieldErrors.terms && (
                <p className="ml-6 mt-1 text-[0.8125rem] text-danger font-medium" role="alert">
                  {fieldErrors.terms}
                </p>
              )}
            </StaggerItem>

            <StaggerItem>
              <motion.button
                type="submit"
                disabled={isLoading || !terms}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: "spring", stiffness: 420, damping: 18 }}
                className={cn(
                  buttonVariants({ variant: "primary", size: "lg" }),
                  "w-full h-13",
                )}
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
              </motion.button>
            </StaggerItem>
          </StaggerContainer>

          <motion.p
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
            className="mt-8 text-center type-body text-ink-muted"
          >
            Already have an account?{" "}
            <Link
              href="/auth/sign-in"
              className="text-emerald hover:underline font-medium transition-colors"
            >
              Sign in
            </Link>
            .
          </motion.p>
        </motion.form>
      }
    />
  );
}

/* ------------------------------------------------------------------ */
/* Stagger container for staggered form-field entrance.               */
/* ------------------------------------------------------------------ */

function StaggerContainer({
  children,
  once = true,
  reduced = false,
}: { children: React.ReactNode; once?: boolean; reduced?: boolean | null }) {
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: reduced
            ? { staggerChildren: 0, delayChildren: 0 }
            : { staggerChildren: 0.1, delayChildren: 0.12 },
        },
      }}
    >
      {children}
    </motion.div>
  );
}

function StaggerItem({ children }: { children: React.ReactNode }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      variants={fieldVariants}
      initial={reduced ? "visible" : "hidden"}
      transition={{ duration: 0.45, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}
