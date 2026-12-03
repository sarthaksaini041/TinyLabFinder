export const PCIE_SHORTLIST_MAX = 3;

export function toggleShortlist(current: string[], slug: string): string[] {
  return current.includes(slug)
    ? current.filter((value) => value !== slug)
    : current.length < PCIE_SHORTLIST_MAX ? [...current, slug] : current;
}

export function comparisonHref(shortlist: string[]): string | null {
  const unique = [...new Set(shortlist)].slice(0, PCIE_SHORTLIST_MAX);
  if (unique.length < 2) return null;
  return `/compare?m=${unique.map(encodeURIComponent).join(",")}`;
}
