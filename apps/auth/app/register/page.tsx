"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api } from "@netgarage/api-client";
import { authClient, sanitizeRedirectUrl } from "@netgarage/auth";
import { Logo } from "@netgarage/ui";
import {
  Building2,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  User,
  Lock,
  Mail,
  Loader2,
  Eye,
  EyeOff,
  Globe,
} from "lucide-react";

function MinimalRegisterForm() {
  const { data: session } = authClient.useSession();
  const [verificationSent, setVerificationSent] = useState(false);
  const searchParams = useSearchParams();
  const rawRedirectUrl = searchParams.get("redirect_url") || searchParams.get("callbackUrl");
  const redirectUrl = sanitizeRedirectUrl(rawRedirectUrl, "/");

  const [showPassword, setShowPassword] = useState(false);
  const [isCheckingEmail, setIsCheckingEmail] = useState(false);
  const [emailStatus, setEmailStatus] = useState<"idle" | "available" | "taken">("idle");

  const [formData, setFormData] = useState({
    companyName: "",
    slug: "",
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    const draft = sessionStorage.getItem("netgarage-onboarding");
    if (draft) {
      try { setFormData(previous => ({ ...previous, ...JSON.parse(draft), password: "", confirmPassword: "" })); } catch { sessionStorage.removeItem("netgarage-onboarding"); }
    }
  }, []);

  // Email availability debounced check
  useEffect(() => {
    const email = formData.email.trim();
    if (session || !email || !email.includes("@") || !email.includes(".")) return;

    const timer = setTimeout(async () => {
      setIsCheckingEmail(true);
      try {
        const res = await api.checkEmail(email);
        if (res.exists) {
          setEmailStatus("taken");
          setErrors((prev) => ({
            ...prev,
            email: "This email is already registered.",
          }));
        } else {
          setEmailStatus("available");
          setErrors((prev) => {
            const next = { ...prev };
            delete next.email;
            return next;
          });
        }
      } catch {
        setEmailStatus("idle");
      } finally {
        setIsCheckingEmail(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [formData.email, session]);

  const handleCompanyNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.value;
    const generatedSlug = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");

    setFormData((prev) => ({
      ...prev,
      companyName: name,
      slug: generatedSlug,
    }));
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.companyName.trim()) newErrors.companyName = "Company name is required";
    if (!formData.slug.trim()) newErrors.slug = "Workspace identifier is required";
    if (!formData.firstName.trim()) newErrors.firstName = "First name is required";
    if (!formData.lastName.trim()) newErrors.lastName = "Last name is required";
    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = "Please enter a valid email address";
    } else if (!session && emailStatus === "taken") {
      newErrors.email = "Email already in use";
    }
    if (!session && !formData.password) {
      newErrors.password = "Password is required";
    } else if (!session && formData.password.length < 12) {
      newErrors.password = "Password must be at least 12 characters";
    }
    if (!session && formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    setApiError(null);

    try {
      if (!session) {
        const password = formData.password;
        const draft = { companyName: formData.companyName, slug: formData.slug,
          firstName: formData.firstName, lastName: formData.lastName, email: formData.email };
        sessionStorage.setItem("netgarage-onboarding", JSON.stringify(draft));
        const result = await authClient.signUp.email({
          email: formData.email.trim().toLowerCase(), password,
          name: `${formData.firstName.trim()} ${formData.lastName.trim()}`,
          callbackURL: `/register?redirect_url=${encodeURIComponent(redirectUrl)}`,
        });
        if (result.error) throw new Error(result.error.message || "Unable to create account");
        setFormData(previous => ({ ...previous, password: "", confirmPassword: "" }));
        setVerificationSent(true);
        setIsSubmitting(false);
        return;
      }
      await api.registerTenant({
        name: formData.companyName.trim(),
        slug: formData.slug.trim(),
        domain: `${formData.slug.trim()}.netgarage.in`,
        admin_first_name: formData.firstName.trim(),
        admin_last_name: formData.lastName.trim(),
        admin_email: formData.email.trim().toLowerCase(),
        branch_name: "Headquarters",
      });

      sessionStorage.removeItem("netgarage-onboarding");
      window.location.assign(redirectUrl === "/" ? "/" : redirectUrl);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to create organization.";
      setApiError(msg);
      setIsSubmitting(false);
    }
  };

  if (verificationSent) return <main className="min-h-screen grid place-items-center p-6"><div className="max-w-sm space-y-4"><h1 className="text-xl font-semibold">Verify your email</h1><p>Check your inbox, then follow the verification link to finish creating your workspace.</p><Link href="/login">Back to sign in</Link></div></main>;

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[var(--canvas-subtle)] text-[var(--ink-primary)] p-4 sm:p-6">
      <div className="w-full max-w-md rounded-2xl bg-[var(--surface-default)] border border-[var(--border-subtle)] shadow-xl shadow-black/5 p-6 sm:p-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col items-center text-center space-y-2.5">
          <div className="p-3 rounded-2xl bg-violet-500/10 border border-violet-500/20 text-violet-600">
            <Logo size={30} />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[var(--ink-primary)]">
              Create Organization
            </h1>
            <p className="text-xs text-[var(--ink-secondary)] pt-0.5">
              Set up your automotive workspace and NetGarage ID
            </p>
          </div>
        </div>

        {apiError && (
          <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 rounded-xl p-3 flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-300">
            <AlertCircle size={16} className="shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
            <span>{apiError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Company Name */}
          <div>
            <label className="block text-xs font-semibold text-[var(--ink-primary)] mb-1">
              Organization / Dealership Name
            </label>
            <div className="relative">
              <input
                type="text"
                value={formData.companyName}
                onChange={handleCompanyNameChange}
                placeholder="Apex Automotive Group"
                required
                className={`w-full h-10 pl-9 pr-3 rounded-xl bg-[var(--canvas-subtle)] border ${
                  errors.companyName ? "border-rose-500" : "border-[var(--border-subtle)]"
                } text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:outline-none focus:ring-2 focus:ring-violet-500 transition-all`}
              />
              <Building2 size={15} className="absolute left-3 top-2.5 text-[var(--ink-tertiary)]" />
            </div>
            {errors.companyName && (
              <span className="text-[11px] text-rose-500 mt-1 block">{errors.companyName}</span>
            )}
          </div>

          {/* Workspace Slug */}
          <div>
            <label className="block text-xs font-semibold text-[var(--ink-primary)] mb-1">
              Workspace Domain
            </label>
            <div className="relative flex items-center">
              <input
                type="text"
                value={formData.slug}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""),
                  }))
                }
                placeholder="apex-auto"
                required
                className={`w-full h-10 pl-9 pr-28 rounded-xl bg-[var(--canvas-subtle)] border ${
                  errors.slug ? "border-rose-500" : "border-[var(--border-subtle)]"
                } text-xs text-[var(--ink-primary)] font-mono placeholder:text-[var(--ink-tertiary)] focus:outline-none focus:ring-2 focus:ring-violet-500 transition-all`}
              />
              <Globe size={15} className="absolute left-3 top-2.5 text-[var(--ink-tertiary)]" />
              <span className="absolute right-3 text-[11px] font-mono text-[var(--ink-tertiary)] select-none">
                .netgarage.in
              </span>
            </div>
            {errors.slug && (
              <span className="text-[11px] text-rose-500 mt-1 block">{errors.slug}</span>
            )}
          </div>

          {/* Admin Name (2 columns) */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-primary)] mb-1">
                First Name
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={formData.firstName}
                  onChange={(e) => setFormData((prev) => ({ ...prev, firstName: e.target.value }))}
                  placeholder="John"
                  required
                  className="w-full h-10 pl-8 pr-3 rounded-xl bg-[var(--canvas-subtle)] border border-[var(--border-subtle)] text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:outline-none focus:ring-2 focus:ring-violet-500 transition-all"
                />
                <User size={14} className="absolute left-2.5 top-3 text-[var(--ink-tertiary)]" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-primary)] mb-1">
                Last Name
              </label>
              <input
                type="text"
                value={formData.lastName}
                onChange={(e) => setFormData((prev) => ({ ...prev, lastName: e.target.value }))}
                placeholder="Doe"
                required
                className="w-full h-10 px-3 rounded-xl bg-[var(--canvas-subtle)] border border-[var(--border-subtle)] text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:outline-none focus:ring-2 focus:ring-violet-500 transition-all"
              />
            </div>
          </div>

          {/* Work Email */}
          <div>
            <label className="block text-xs font-semibold text-[var(--ink-primary)] mb-1">
              Corporate Work Email
            </label>
            <div className="relative">
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
                placeholder="admin@dealership.com"
                required
                className={`w-full h-10 pl-9 pr-8 rounded-xl bg-[var(--canvas-subtle)] border ${
                  errors.email ? "border-rose-500" : "border-[var(--border-subtle)]"
                } text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:outline-none focus:ring-2 focus:ring-violet-500 transition-all`}
              />
              <Mail size={15} className="absolute left-3 top-2.5 text-[var(--ink-tertiary)]" />
              <div className="absolute right-3 top-3">
                {isCheckingEmail && <Loader2 size={14} className="animate-spin text-violet-500" />}
                {!isCheckingEmail && emailStatus === "available" && (
                  <CheckCircle2 size={14} className="text-emerald-500" />
                )}
              </div>
            </div>
            {errors.email && (
              <span className="text-[11px] text-rose-500 mt-1 block">{errors.email}</span>
            )}
          </div>

          {/* Password & Confirm Password */}
          {!session && <><div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-primary)] mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={formData.password}
                  onChange={(e) => setFormData((prev) => ({ ...prev, password: e.target.value }))}
                  placeholder="Min 12 chars"
                  required
                  className="w-full h-10 pl-8 pr-8 rounded-xl bg-[var(--canvas-subtle)] border border-[var(--border-subtle)] text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:outline-none focus:ring-2 focus:ring-violet-500 transition-all"
                />
                <Lock size={14} className="absolute left-2.5 top-3 text-[var(--ink-tertiary)]" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-3 text-[var(--ink-tertiary)] hover:text-[var(--ink-primary)]"
                >
                  {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-primary)] mb-1">
                Confirm
              </label>
              <input
                type={showPassword ? "text" : "password"}
                value={formData.confirmPassword}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, confirmPassword: e.target.value }))
                }
                placeholder="Repeat password"
                required
                className="w-full h-10 px-3 rounded-xl bg-[var(--canvas-subtle)] border border-[var(--border-subtle)] text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:outline-none focus:ring-2 focus:ring-violet-500 transition-all"
              />
            </div>
          </div>
          {errors.password && (
            <span className="text-[11px] text-rose-500 block">{errors.password}</span>
          )}
          {errors.confirmPassword && (
            <span className="text-[11px] text-rose-500 block">{errors.confirmPassword}</span>
          )}</>}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-11 px-4 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-semibold text-xs shadow-md shadow-violet-500/20 transition-all cursor-pointer disabled:opacity-70 mt-2"
          >
            {isSubmitting ? (
              <Loader2 size={16} className="animate-spin text-white" />
            ) : (
              <>
                <span>Create Workspace & Continue</span>
                <ArrowRight size={14} />
              </>
            )}
          </button>
        </form>

        {/* Footer */}
        <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--ink-secondary)]">
          <span>Already registered?</span>
          <Link
            href={`/login?redirect_url=${encodeURIComponent(redirectUrl)}`}
            className="font-semibold text-violet-600 hover:text-violet-500 transition-colors"
          >
            Sign in &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[var(--canvas-subtle)]">
          <Loader2 size={24} className="animate-spin text-violet-600" />
        </div>
      }
    >
      <MinimalRegisterForm />
    </Suspense>
  );
}
