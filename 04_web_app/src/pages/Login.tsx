import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart3, ShieldCheck, UserCog, Eye, ArrowRight, Search } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { useAuth, useData } from '../store/appStore';
import { DEMO_BANNER_TEXT } from '../constants';
import { Alert, AlertDescription } from '../components/ui/alert';

const DEMO_USERS = [
  {
    id: 'demo-user-admin',
    name: 'Demo Admin',
    email: 'admin@feedbacklens.demo',
    role: 'admin' as const,
    icon: ShieldCheck,
    blurb: 'Full access: uploads, classification, user and reference management.',
  },
  {
    id: 'demo-user-analyst',
    name: 'Demo Analyst',
    email: 'analyst@feedbacklens.demo',
    role: 'analyst' as const,
    icon: UserCog,
    blurb: 'Upload, import, explore feedback and assign complaint themes.',
  },
  {
    id: 'demo-user-viewer',
    name: 'Demo Viewer',
    email: 'viewer@feedbacklens.demo',
    role: 'viewer' as const,
    icon: Eye,
    blurb: 'Read-only access to dashboards, reviews and analysis.',
  },
];

export default function Login() {
  const { signIn } = useAuth();
  const { state } = useData();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  function handleDemoLogin(userId: string) {
    const user = DEMO_USERS.find((u) => u.id === userId);
    if (!user) return;
    signIn(user);
    navigate('/overview');
  }

  function handlePasswordLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Enter both email and password, or use a demo role below.');
      return;
    }
    // Live Supabase email/password auth is not wired in this prototype build.
    // Rather than fake a session, we explain and route to the demo roles.
    setError(
      'Email/password sign-in requires live Supabase Auth configuration, which is not connected in this prototype. Use a demo role below to explore the full application.'
    );
  }

  const reviewCount = state.reviews.length;
  const batchCount = state.batches.length;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <div className="flex items-center justify-center bg-amber-100 px-4 py-1.5 text-center text-xs font-medium text-amber-900">
        {DEMO_BANNER_TEXT}
      </div>
      <div className="flex flex-1 items-center justify-center p-4">
        <div className="w-full max-w-4xl overflow-hidden rounded-xl border bg-card shadow-sm md:grid md:grid-cols-2">
          {/* Brand panel */}
          <div className="hidden flex-col justify-between bg-navy-900 p-8 text-white md:flex">
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-800 ring-1 ring-teal-400/60">
                  <Search className="h-4.5 w-4.5 text-teal-300" strokeWidth={2.5} />
                </span>
                <span className="text-lg font-semibold">
                  FeedbackLens <span className="text-teal-400">AI</span>
                </span>
              </div>
              <p className="mt-6 text-2xl font-semibold leading-snug">
                Turn customer reviews into product intelligence.
              </p>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                Sentiment, complaint themes and product opportunities for Swiggy and
                Zomato review data — built on your existing VADER pipeline and Power
                BI analysis.
              </p>
            </div>
            <div className="text-xs text-slate-400">
              {reviewCount} synthetic reviews · {batchCount} sample import batches · 6
              complaint themes
            </div>
          </div>

          {/* Login panel */}
          <div className="p-6 sm:p-8">
            <h1 className="text-xl font-semibold">Sign in</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Internal product analysis team workspace.
            </p>

            <form onSubmit={handlePasswordLogin} className="mt-6 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
              </div>
              {error && (
                <Alert variant="destructive">
                  <AlertDescription className="text-xs">{error}</AlertDescription>
                </Alert>
              )}
              <Button type="submit" className="w-full">
                Sign in <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </form>

            <div className="my-6 flex items-center gap-3">
              <span className="h-px flex-1 bg-border" />
              <span className="text-xs uppercase tracking-wide text-muted-foreground">
                Demo roles
              </span>
              <span className="h-px flex-1 bg-border" />
            </div>

            <div className="space-y-2">
              {DEMO_USERS.map((u) => (
                <button
                  key={u.id}
                  onClick={() => handleDemoLogin(u.id)}
                  className="flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-colors hover:border-teal-300 hover:bg-teal-50/50"
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-teal-50 text-teal-700">
                    <u.icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">
                      Continue as {u.name}
                      <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                        {u.role}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {u.blurb}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
