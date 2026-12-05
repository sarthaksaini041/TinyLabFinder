export const MEDIA_CHECK_GUIDE = "/guides/quick-sync-generations-plex-jellyfin";

export const mediaCheckHref = (modelSlug: string) => `${MEDIA_CHECK_GUIDE}?model=${encodeURIComponent(modelSlug)}#media-check`;

export function mediaModelFromSearch<T extends { slug: string }>(search: URLSearchParams, models: readonly T[]): T | undefined {
  const values = search.getAll("model");
  return values.length === 1 ? models.find((m) => m.slug === values[0]) : undefined;
}
