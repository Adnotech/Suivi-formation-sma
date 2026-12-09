import { AlertCircle, Loader2, Mail } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { supabase } from '@/lib/supabase';
import { errorTextClass, inputClass, labelClass, primaryButtonClass, secondaryButtonClass } from '@/components/ui/styles';

type ForgotPasswordFormProps = {
  onBack: () => void;
};

export default function ForgotPasswordForm({ onBack }: ForgotPasswordFormProps) {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin,
    });
    setSubmitting(false);
    if (resetError) {
      setError(
        resetError.status === 429
          ? 'Trop de demandes. Veuillez patienter quelques minutes avant de réessayer.'
          : 'Envoi impossible pour le moment. Veuillez réessayer.',
      );
      return;
    }
    setSent(true);
  };

  if (sent) {
    return (
      <div className="space-y-5">
        <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-3 text-sm text-emerald-800">
          Si un compte existe pour cette adresse, un e-mail contenant le lien de réinitialisation vient d’être envoyé.
        </p>
        <button type="button" onClick={onBack} className={`${secondaryButtonClass} w-full`}>
          Retour à la connexion
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <p className="text-sm text-slate-600">
        Saisissez l’adresse e-mail de votre compte. Nous vous enverrons un lien pour choisir un nouveau mot de passe.
      </p>
      <div>
        <label htmlFor="forgot-email" className={labelClass}>E-mail</label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input id="forgot-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={`${inputClass} pl-9`} placeholder="vous@exemple.com" />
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
        Envoyer le lien
      </button>
      <button type="button" onClick={onBack} className={`${secondaryButtonClass} w-full`}>
        Retour à la connexion
      </button>
    </form>
  );
}
