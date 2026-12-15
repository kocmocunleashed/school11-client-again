import type { Resource } from "./admin-validation";

export const PUBLIC_CONTENT_CACHE_SECONDS = 300;

// Joined child records must expire the same reads as their parent.
const groups = {
  news: "news", teachers: "teachers", settings: "settings", podcasts: "podcasts",
  years: "achievements", achievements: "achievements", sections: "courses", courseItems: "courses",
  hallOfFame: "hallOfFame", events: "events", landingTimeline: "landingTimeline",
} as const satisfies Record<Exclude<Resource, "applications">, string>;

export type PublicResource = keyof typeof groups;

export function isPublicContentResource(resource: string): resource is PublicResource {
  return Object.hasOwn(groups, resource);
}

export function publicCacheTag(resource: PublicResource) {
  return `school11-public:${groups[resource]}`;
}
