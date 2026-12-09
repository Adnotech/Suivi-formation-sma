import { Loader2, Lock, Mail, User, Calendar, AlertCircle } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import BrandHeader from '@/components/auth/BrandHeader';
import ForgotPasswordForm from '@/components/auth/ForgotPasswordForm';
import { supabase } from '@/lib/supabase';
import { maskDisplayDateInput, parseDisplayDate } from '@/lib/dates';
import { errorTextClass, inputClass, labelClass, primaryButtonClass, secondaryButtonClass } from '@/components/ui/styles';

type Mode = 'signin' | 'signup';

function translateAuthError(message: string): string {
  if (message.includes('Invalid login credentials')) return 'E-mail ou mot de passe incorrect.';
  if (message.includes('already registered')) return 'Un compte existe déjà avec cet e-mail.';
  if (message.includes('at least')) return 'Le mot de passe doit contenir au moins 6 caractères.';
  if (message.includes('Email not confirmed')) return 'Votre e-mail n’est pas encore confirmé.';
  return 'Une erreur est survenue. Veuillez réessayer.';
}

function SocialButtons({ onError }: { onError: (message: string) => void }) {
  const signInWith = async (provider: 'google' | 'apple') => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin },
    });
    if (error) onError('Connexion impossible avec ce fournisseur pour le moment.');
  };

  return (
    <div className="mt-6">
      <div className="flex items-center gap-3 text-xs uppercase tracking-wide text-slate-400">
        <span className="h-px flex-1 bg-slate-200" />
        ou
        <span className="h-px flex-1 bg-slate-200" />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <button type="button" onClick={() => signInWith('google')} className={secondaryButtonClass}>
          Google
        </button>
        <button type="button" onClick={() => signInWith('apple')} className={secondaryButtonClass}>
          Apple
        </button>
      </div>
    </div>
  );
}

function SignInForm({ onForgot }: { onForgot: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (signInError) setError(translateAuthError(signInError.message));
    setSubmitting(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="signin-email" className={labelClass}>E-mail</label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input id="signin-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={`${inputClass} pl-9`} placeholder="vous@exemple.com" />
        </div>
      </div>
      <div>
        <label htmlFor="signin-password" className={labelClass}>Mot de passe</label>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input id="signin-password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={`${inputClass} pl-9`} />
        </div>
        <div className="mt-2 text-right">
          <button type="button" onClick={onForgot} className="text-sm font-medium text-teal-700 transition hover:text-teal-900">
            Mot de passe oublié ?
          </button>
        </div>
      </div>
      {error && (
        <p role="alert" className={errorTextClass}>
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </p>
      )}
      <button type="submit" disabled={submitting} className={`${primaryButtonClass} w-full`}>
        {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
        Se connecter
      </button>
    </form>
  );
}

function SignUpForm() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const birthIso = parseDisplayDate(birthDate);
    if (!birthIso) {
      setError('Date de naissance invalide (format jj-mm-aaaa).');
      return;
    }
    setSubmitting(true);
    setError(null);
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { first_name: firstName.trim(), last_name: lastName.trim(), birth_date: birthIso },
      },
    });
    if (signUpError) {
      setError(translateAuthError(signUpError.message));
    } else if (!data.session) {
      setError('Compte créé. Veuillez vérifier votre e-mail avant de vous connecter.');
    }
    setSubmitting(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="signup-first" className={labelClass}>Prénom</label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input id="signup-first" required autoComplete="given-name" value={firstName} onChange={(e) => setFirstName(e.target.value)} className={`${inputClass} pl-9`} />
          </div>
        </div>
        <div>
          <label htmlFor="signup-last" className={labelClass}>Nom</label>
          <input id="signup-last" required autoComplete="family-name" value={lastName} onChange={(e) => setLastName(e.target.value)} className={inputClass} />
        </div>
      </div>
      <div>
        <label htmlFor="signup-birth" className={labelClass}>Date de naissance</label>
        <div className="relative">
          <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input id="signup-birth" inputMode="numeric" required placeholder="jj-mm-aaaa" value={birthDate} onChange={(e) => setBirthDate(maskDisplayDateInput(e.target.value))} className={`${inputClass} pl-9`} />
        </div>
      </div>
      <div>
        <label htmlFor="signup-email" className={labelClass}>E-mail</label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input id="signup-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={`${inputClass} pl-9`} placeholder="vous@exemple.com" />
        </div>
      </div>
      <div>
        <label htmlFor="signup-password" className={labelClass}>Mot de passe</label>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input id="signup-password" type="password" required minLength={6} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={`${inputClass} pl-9`} placeholder="6 caractères minimum" />
        </div>
      </div>
      {error && (
        <p role="alert" className={errorTextClass}>
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </p>
      )}
      <button type="submit" disabled={submitting} className={`${primaryButtonClass} w-full`}>
        {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
        Créer mon compte
      </button>
    </form>
  );
}

export default function AuthScreen() {
  const [mode, setMode] = useState<Mode>('signin');
  const [forgotOpen, setForgotOpen] = useState(false);
  const [socialError, setSocialError] = useState<string | null>(null);

  const tabClass = (active: boolean) =>
    `rounded-lg px-4 py-2 text-sm font-semibold transition ${
      active ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
    }`;

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md">
        <BrandHeader />
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          {forgotOpen ? (
            <>
              <h2 className="mb-6 text-lg font-semibold text-slate-900">Réinitialiser le mot de passe</h2>
              <ForgotPasswordForm onBack={() => setForgotOpen(false)} />
            </>
          ) : (
            <>
              <div role="tablist" className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
                <button type="button" role="tab" aria-selected={mode === 'signin'} onClick={() => setMode('signin')} className={tabClass(mode === 'signin')}>
                  Connexion
                </button>
                <button type="button" role="tab" aria-selected={mode === 'signup'} onClick={() => setMode('signup')} className={tabClass(mode === 'signup')}>
                  Inscription
                </button>
              </div>
              {mode === 'signin' ? <SignInForm onForgot={() => setForgotOpen(true)} /> : <SignUpForm />}
              <SocialButtons onError={setSocialError} />
              {socialError && (
                <p role="alert" className={`${errorTextClass} mt-4`}>
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  {socialError}
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
