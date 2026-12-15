// Shared event names without pulling demo seeds into the public client bundle.
export const MOCK_ADMIN_STORAGE_KEY = "school11-redesign:mock-admin:v1";
export const MOCK_ADMIN_CHANGE_EVENT = "school11-redesign:mock-admin-change";

/** Most preview visitors have no local edits and need none of the CMS seed data. */
export function hasLocalPreview() {
  try {
    return window.localStorage.getItem(MOCK_ADMIN_STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}
