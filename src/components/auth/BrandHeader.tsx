export default function BrandHeader() {
  return (
    <div className="flex flex-col items-center text-center">
      <img
        src="/LOGO_SUIVI_FORMATION_SMA.png"
        alt="Logo Suivi Formation SMA"
        className="h-20 w-20 rounded-2xl object-cover shadow-lg shadow-slate-900/15"
      />
      <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-900">SUIVI FORMATION SMA</h1>
      <p className="mt-1 text-sm text-slate-500">Sonatrach Management Academy</p>
    </div>
  );
}
