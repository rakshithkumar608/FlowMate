'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Filter,
  Layers,
  Lock,
  Mail,
  User,
  Users,
  Webhook,
  Zap,
} from 'lucide-react';
import { apiFetch, ApiClientError } from '@/lib/api-client';
import { FlowMateLogo } from '@/components/brand/flowmate-logo';
import { IntegrationIcon } from '@/components/brand/integration-icons';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/features/auth/auth-context';
import { OAuthButtons } from '@/features/auth/oauth-buttons';
import { resolvePostAuthRoute } from '@/features/auth/post-auth-redirect';

const registerFormSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required').max(100),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(10, 'Password must be atleast 10 ccharacters').max(128),
  confirmPassword: z.string().min(1, 'Please confirm your password'),
  acceptTerms: z.boolean().refine((v) => v === true, {
    message: 'You must accept the Terms of Service and Privacy Policy',
  }),
})
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Password do not match',
    path: ['confirmPassword'],
  });

type RegisterFormValues = z.infer<typeof registerFormSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);

  useEffect(() => {
    if (isLoading || !user) return;
    let active = true;
    resolvePostAuthRoute().then((target) => {
      if (active) router.replace(target);
    });
    return () => {
      active = false;
    };
  }, [isLoading, user, router]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      acceptTerms: false,
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      await apiFetch('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: values.name,
          email: values.email,
          password: values.password,
          acceptTerms: values.acceptTerms,
        }),
      });
      setRegisteredEmail(values.email);
    } catch (err) {
      setServerError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to create your account right now. Please try again.',
      );
    }
  };
  return (
    <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-12">
      <div className="hidden lg:col-span-6 lg:block">
        <FlowMateLogo href="/" />
        <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-fm-text">Create your <span className="block text-fm-emerald">FlowMate Account</span>
        </h1>
        <p className="mt-3 text-base text-fm-secondary">
          Start automating your workflows in minutes with deterministic execution and safe recovery.
        </p>

        <div className="mt-8 rounded-2xl border border-fm-border bg-fm-surface p-5 shadow-lg">
          <div className="mb-3 flex items-center justify-between text-xs font-semibold text-fm-text">
            <span>Client Enquiry Automation</span>
            <span className="rounded-full bg-fm-mint px-2.5 py-0.5 text-emerald-900">
              Sample Preview
            </span>
          </div>
          <div className="grid grid-cols-4 gap-2 rounded-xl bg-fm-bg p-3">
            {[
              { label: 'Webhook', sub: 'Trigger', icon: <Webhook className="h-4 w-4 text-fm-emerald" /> },
              { label: 'Validate', sub: 'Schema', icon: <Filter className="h-4 w-4 text-fm-nodePurple" /> },
              { label: 'MongoDB', sub: 'Save DB', icon: <IntegrationIcon integrationKey="mongodb" /> },
              { label: 'Slack', sub: 'Notify', icon: <IntegrationIcon integrationKey="slack" /> },
            ].map((node) => (
              <div
                key={node.label}
                className="flex flex-col items-center rounded-lg border border-fm-border bg-fm-surface p-2.5 text-center shadow-sm">
                {node.icon}
                <span className="mt-1.5 text-[11px] font-semibold text-fm-text">{node.label}</span>
                <span className="text-[10px] text-fm-secondary">{node.sub}</span>
              </div>
            ))}
          </div>
        </div>

        <ul className="mt-8 space-y-4">
          {[
            { icon: Zap, title: 'Automate Repetitive Work', body: 'Replace manual steps with reliable DAG runs.' },
            { icon: Layers, title: 'Connect Your Core Tools', body: 'Integrates cleanly with MongoDB, Gmail, Slack, GitHub, and Notion.' },
            { icon: Users, title: 'Collaborate With Your Team', body: 'Build, approve, and manage shared workspaces.' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.title} className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-fm-mint text-emerald-800">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-fm-text">{item.title}</p>
                  <p className="text-xs text-fm-secondary">{item.body}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Right Registration Card */}
      <div className="mx-auto w-full max-w-md rounded-2xl border border-fm-border bg-fm-surface p-8 shadow-xl lg:col-span-6 lg:max-w-none">
        <div className="mb-6 lg:hidden">
          <FlowMateLogo href="/" />
        </div>

        <h2 className="text-2xl font-bold tracking-tight text-fm-text">Create an Account</h2>
        <p className="mt-1 text-sm text-fm-secondary">
          Join FlowMate and start building reliable automations.
        </p>

        {registeredEmail ? (
          <Alert variant="success" className="mt-6 space-y-2 text-emerald-900">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-4 w-4" />
              Account created
            </div>
            <p className="text-xs leading-5">
              A verification link was issued for <strong>{registeredEmail}</strong>. Check your SMTP
              inbox to verify your email, then sign in.
            </p>
            <div className="pt-2">
              <Button size="sm" asChild>
                <Link href="/login">Go to Sign in</Link>
              </Button>
            </div>
          </Alert>
        ) : (
          <>
            {serverError && (
              <Alert variant="error" className="mt-5">
                {serverError}
              </Alert>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-fm-text">
                  Full Name
                </label>
                <div className="relative mt-1.5">
                  <User
                    className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-fm-secondary"
                    aria-hidden="true"
                  />
                  <Input
                    id="name"
                    type="text"
                    autoComplete="name"
                    placeholder="Enter your full name"
                    className="pl-9"
                    {...register('name')}
                  />
                </div>
                {errors.name && (
                  <p className="mt-1 text-xs text-fm-error">{errors.name.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="reg-email" className="block text-sm font-medium text-fm-text">
                  Work Email
                </label>
                <div className="relative mt-1.5">
                  <Mail
                    className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-fm-secondary"
                    aria-hidden="true"
                  />
                  <Input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    placeholder="name@company.com"
                    className="pl-9"
                    {...register('email')}
                  />
                </div>
                {errors.email && (
                  <p className="mt-1 text-xs text-fm-error">{errors.email.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="reg-password" className="block text-sm font-medium text-fm-text">
                  Password
                </label>
                <div className="relative mt-1.5">
                  <Lock
                    className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-fm-secondary"
                    aria-hidden="true"
                  />
                  <Input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="At least 10 characters"
                    className="pl-9 pr-10"
                    {...register('password')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-2.5 rounded p-1 text-fm-secondary hover:text-fm-text"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-xs text-fm-error">{errors.password.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-medium text-fm-text">
                  Confirm Password
                </label>
                <div className="relative mt-1.5">
                  <Lock
                    className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-fm-secondary"
                    aria-hidden="true"
                  />
                  <Input
                    id="confirmPassword"
                    type={showConfirm ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Re-enter your password"
                    className="pl-9 pr-10"
                    {...register('confirmPassword')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((prev) => !prev)}
                    aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute right-2.5 top-2.5 rounded p-1 text-fm-secondary hover:text-fm-text"
                  >
                    {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="mt-1 text-xs text-fm-error">{errors.confirmPassword.message}</p>
                )}
              </div>

              <div>
                <label className="flex cursor-pointer items-start gap-2.5 text-xs text-fm-secondary">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 rounded border-fm-border accent-[#047857]"
                    {...register('acceptTerms')}
                  />
                  <span>
                    I agree to the{' '}
                    <Link href="/docs/overview" className="font-medium text-emerald-700 underline">
                      Terms of Service
                    </Link>{' '}
                    and{' '}
                    <Link href="/docs/overview" className="font-medium text-emerald-700 underline">
                      Privacy Policy
                    </Link>
                    .
                  </span>
                </label>
                {errors.acceptTerms && (
                  <p className="mt-1 text-xs text-fm-error">{errors.acceptTerms.message}</p>
                )}
              </div>

              <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
                {isSubmitting ? 'Creating account...' : 'Create Account'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </form>

            <div className="my-5 flex items-center gap-3 text-xs text-fm-secondary">
              <span className="h-px flex-1 bg-fm-border" />
              <span>Or sign up with</span>
              <span className="h-px flex-1 bg-fm-border" />
            </div>

            <OAuthButtons />

            <p className="mt-6 text-center text-sm text-fm-secondary">
              Already have an account?{' '}
              <Link href="/login" className="font-semibold text-emerald-700 hover:underline">
                Log in
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  )
}