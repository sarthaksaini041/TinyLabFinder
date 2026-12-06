export interface AuthorProfile {
  name: string | null;
  bio: string | null;
  hardwareRun: string[];
  links: { label: string; url: string }[];
  path: string;
}

// Fill these fields with approved, verifiable biographical details before publishing a person.
export const AUTHORS: Record<"author" | "reviewer", AuthorProfile> = {
  author: { name: null, bio: null, hardwareRun: [], links: [], path: "/about#editorial-author" },
  reviewer: { name: null, bio: null, hardwareRun: [], links: [], path: "/about#editorial-reviewer" },
};

export function publishedAuthor(profile: AuthorProfile) {
  const name = profile.name?.trim();
  const bio = profile.bio?.trim();
  return name && bio ? { ...profile, name, bio } : null;
}
