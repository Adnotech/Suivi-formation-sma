import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';

export default function OfflineBanner() {
  const online = useOnlineStatus();

  return (
    <div
      className={`sticky top-0 z-[60] flex items-center justify-center gap-2 bg-amber-500 px-4 py-2 text-sm font-semibold text-white shadow-md transition-all duration-300 ${
        online ? '-translate-y-full opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'
      }`}
      role="alert"
      aria-hidden={online}
    >
      <WifiOff className="h-4 w-4 shrink-0" />
      <span>Hors connexion — Les données peuvent ne pas être à jour.</span>
    </div>
  );
}
