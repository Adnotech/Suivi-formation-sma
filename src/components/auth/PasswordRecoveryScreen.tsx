import { AlertCircle, Loader2, Lock } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import BrandHeader from '@/components/auth/BrandHeader';
import { errorTextClass, inputClass, labelClass, primaryButtonClass } from '@/components/ui/styles';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';

export default function PasswordRecoveryScreen() {
  const { clearPasswordRecovery } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (password !== confirmation) {
      setError('Les deux mots de passe ne correspondent pas.');
      return;
    }
    setSubmitting(true);
    setError(null);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setSubmitting(false);
    if (updateError) {
      setError('Le mot de passe n’a pas pu être modifié. Le lien a peut-être expiré, demandez-en un nouveau.');
      return;
    }
    clearPasswordRecovery();
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md">
        <BrandHeader />
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-lg font-semibold text-slate-900">Nouveau mot de passe</h2>
          <p className="mt-1 text-sm text-slate-500">Choisissez le nouveau mot de passe de votre compte.</p>
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="reset-password" className={labelClass}>Nouveau mot de passe</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input id="reset-password" type="password" required minLength={6} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={`${inputClass} pl-9`} placeholder="6 caractères minimum" />
              </div>
            </div>
            <div>
              <label htmlFor="reset-confirmation" className={labelClass}>Confirmer le mot de passe</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input id="reset-confirmation" type="password" required minLength={6} autoComplete="new-password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} className={`${inputClass} pl-9`} />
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
              Enregistrer le mot de passe
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
