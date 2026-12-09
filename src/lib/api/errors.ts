export function describeDataError(error: unknown, fallback: string): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
  if (code === '23503') {
    return 'Cette thématique est déjà utilisée par une ou plusieurs sessions et ne peut pas être supprimée.';
  }
  if (code === '23505') {
    return 'Une thématique portant ce nom existe déjà.';
  }
  if (code === '23P01') {
    return 'Une session existe déjà sur cette période pour votre compte.';
  }
  return fallback;
}
