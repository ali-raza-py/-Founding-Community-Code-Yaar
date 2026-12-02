"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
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

const fieldVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0 },
};

export default function SignInPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefersReduced = useReducedMotion();

  const urlMessage = searchParams.get("message");
  const urlVariant = searchParams.get("variant");

  const redirectTo = validateRedirectDestination(
    searchParams.get("redirectTo") ?? null,
  );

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
          <motion.form
            initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            onSubmit={handleSubmit}
            className="space-y-6"
          >
            <div className="text-center">
              <motion.h1
                initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.05 }}
                className="type-display text-ink"
              >
                Welcome back
              </motion.h1>
              <motion.p
                initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="type-body-muted mt-2"
              >
                Sign in to continue your journey with Code Yaar.
              </motion.p>
            </div>

            {urlMessage && (
              <motion.div
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                role="alert"
                className={cn(
                  "inline-flex w-full items-center gap-3 rounded-lg border p-3 text-sm leading-relaxed mb-6",
                  urlVariant === "success"
                    ? "border-emerald/30 bg-emerald-soft text-emerald-900"
                    : "border-danger/30 bg-danger-soft text-danger",
                )}
              >
                {urlVariant === "success" ? (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 400, damping: 17 }}
                    className="size-5 shrink-0 text-emerald"
                    aria-hidden="true"
                  >
                    ✓
                  </motion.span>
                ) : (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 400, damping: 17 }}
                    className="size-5 shrink-0 text-danger"
                    aria-hidden="true"
                  >
                    !
                  </motion.span>
                )}
                <span>{urlMessage}</span>
              </motion.div>
            )}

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
              </StaggerItem>

              <StaggerItem>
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
              </StaggerItem>

              <StaggerItem>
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
              </StaggerItem>

              <StaggerItem>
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
              </StaggerItem>

              <StaggerItem>
                <motion.p
                  initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }}
                  className="mt-8 text-center type-body text-ink-muted"
                >
                  Don&rsquo;t have an account?{" "}
                  <Link
                    href="/auth/sign-up"
                    className="text-emerald hover:underline font-medium transition-colors"
                  >
                    Create one
                  </Link>
                  .
                </motion.p>
              </StaggerItem>
            </StaggerContainer>
          </motion.form>
        </div>
      </main>
    </div>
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
            : { staggerChildren: 0.09, delayChildren: 0.1 },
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
