export function maskPhone(p: string | null | undefined): string {
  if (!p) return '';
  const d = String(p).replace(/\D/g, '');
  if (d.length === 11) return `${d.slice(0, 3)}-****-${d.slice(7)}`;
  if (d.length === 10) return `${d.slice(0, 3)}-***-${d.slice(6)}`;
  return p;
}
