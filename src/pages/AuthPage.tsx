import { useState } from 'react';
import { Store } from 'lucide-react';
import { Link, navigate, useRoute } from '@/lib/router';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

export function AuthPage() {
  const route = useRoute();
  const isLogin = route.startsWith('/login');
  const { signIn, signUp } = useAuth();
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const redirect = new URLSearchParams(route.split('?')[1] ?? '').get('redirect') ?? '/';

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (isLogin) {
        await signIn(email, password);
        toast('Welcome back!');
      } else {
        await signUp(name, email, password);
        toast('Account created — welcome to NOVA!');
      }
      navigate(redirect);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong.';
      setError(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16">
      <div className="mb-8 text-center">
        <span className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-mint-500 text-night-950">
          <Store className="h-7 w-7" strokeWidth={2.5} />
        </span>
        <h1 className="font-display text-2xl font-bold text-white">
          {isLogin ? 'Welcome back' : 'Create your account'}
        </h1>
        <p className="mt-1 text-sm text-mist-400">
          {isLogin ? 'Sign in to shop and track your orders.' : 'Sign up to start shopping at NOVA.'}
        </p>
      </div>

      <div className="card p-6">
        <form onSubmit={onSubmit} className="space-y-4">
          {!isLogin && (
            <div>
              <label htmlFor="auth-name" className="label">Full name</label>
              <input
                id="auth-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input"
                placeholder="Ada Lovelace"
                autoComplete="name"
              />
            </div>
          )}
          <div>
            <label htmlFor="auth-email" className="label">Email</label>
            <input
              id="auth-email"
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input"
              placeholder="you@example.com"
              autoComplete="email"
            />
          </div>
          <div>
            <label htmlFor="auth-password" className="label">Password</label>
            <input
              id="auth-password"
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input"
              placeholder="••••••••"
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              minLength={6}
            />
          </div>

          {error && (
            <p className="rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {error}
            </p>
          )}

          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy ? 'Please wait…' : isLogin ? 'Sign in' : 'Create account'}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-mist-400">
          {isLogin ? (
            <>
              New to NOVA?{' '}
              <Link to="/signup" className="font-semibold text-mint-400 hover:text-mint-300">
                Create an account
              </Link>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-mint-400 hover:text-mint-300">
                Sign in
              </Link>
            </>
          )}
        </p>
      </div>

      <p className="mt-6 text-center text-xs text-mist-500">
        The very first account created on a fresh store automatically becomes the admin.
      </p>
    </div>
  );
}
