'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button, Input, Label, SegmentedControl, inputStyles } from '@/components/ui';
import { authClient } from '@/lib/auth/client';
import { cn } from '@/utils/cn';

interface SessionUser {
  id: string;
  email: string;
  name?: string | null;
}

export function LoginForm() {
  const t = useTranslations('login');
  const router = useRouter();
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    let active = true;
    authClient
      .getSession()
      .then((res) => {
        if (!active) return;
        const sessionUser = res.data?.user;
        if (sessionUser) {
          setUser({
            id: sessionUser.id,
            email: sessionUser.email,
            name: sessionUser.name,
          });
        }
      })
      .catch(() => {
        // Ignore unconfigured/offline check in UI preview.
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'sign-in') {
        const res = await authClient.signIn.email({ email, password });
        if (res.error) {
          setError(res.error.message ?? t('genericError'));
          return;
        }
        if (res.data?.user) {
          setUser({
            id: res.data.user.id,
            email: res.data.user.email,
            name: res.data.user.name,
          });
          router.push('/dashboard');
          router.refresh();
        }
      } else {
        const res = await authClient.signUp.email({
          email,
          password,
          name: name.trim() || email.split('@')[0] || 'Owner',
        });
        if (res.error) {
          setError(res.error.message ?? t('genericError'));
          return;
        }
        if (res.data?.user) {
          setUser({
            id: res.data.user.id,
            email: res.data.user.email,
            name: res.data.user.name,
          });
          router.push('/dashboard');
          router.refresh();
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('genericError'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignOut() {
    setError(null);
    setSubmitting(true);
    try {
      await authClient.signOut();
      setUser(null);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('genericError'));
    } finally {
      setSubmitting(false);
    }
  }

  if (checkingSession) {
    return <p className="text-sm text-muted">{t('loading')}</p>;
  }

  if (user) {
    return (
      <div className="space-y-4">
        <div className="rounded-panel border border-border bg-warm/50 p-4 text-sm">
          <p className="text-xs text-muted">{t('signedInAs')}</p>
          <p className="mt-1 font-semibold">{user.email}</p>
        </div>
        {error && (
          <p role="alert" className="text-xs text-danger">
            {error}
          </p>
        )}
        <Button
          type="button"
          className="w-full"
          variant="secondary"
          shape="pill"
          disabled={submitting}
          onClick={handleSignOut}
        >
          {t('signOut')}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <SegmentedControl
        aria-label={t('title')}
        value={mode}
        onValueChange={(next) => {
          setError(null);
          setMode(next);
        }}
        className="grid w-full grid-cols-2"
        options={[
          { value: 'sign-in', label: t('modeSignIn') },
          { value: 'sign-up', label: t('modeSignUp') },
        ]}
      />

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === 'sign-up' && (
          <Input
            label={t('nameLabel')}
            type="text"
            autoComplete="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            disabled={submitting}
          />
        )}
        <Input
          label={t('emailLabel')}
          type="email"
          autoComplete="username"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          disabled={submitting}
        />

        <div>
          <Label htmlFor="login-password" required>
            {t('passwordLabel')}
          </Label>
          <div className="relative flex items-center">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              disabled={submitting}
              className={cn(inputStyles, 'pr-10')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 flex size-7 items-center justify-center rounded-full text-muted hover:bg-warm hover:text-foreground"
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </div>

        {error && (
          <p role="alert" className="text-xs text-danger">
            {error}
          </p>
        )}
        <Button
          type="submit"
          className="w-full"
          variant="primary"
          shape="pill"
          disabled={submitting}
        >
          {mode === 'sign-in' ? t('submit') : t('submitSignUp')}
        </Button>
      </form>
    </div>
  );
}
