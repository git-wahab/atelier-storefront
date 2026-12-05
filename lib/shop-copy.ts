/**
 * The shop's standing copy — the notes every product repeats and the contact
 * details — in the one shape every page reads it in.
 *
 * With an API configured it comes from the admin's Settings screen
 * (`GET /settings`), where a field left empty is an empty string here and is
 * left off the page. Without one it is the copy in `lib/config.ts`, which is
 * how the shop renders during design work and in the tests.
 *
 * Plain data, no directive: server components import it directly, and
 * `lib/shop-copy-context.tsx` hands the same object to client components.
 */
import type { Settings } from "./api-types";
import { contact, notes } from "./config";

export type NoteKey = keyof Settings["notes"];
export type ContactKey = keyof Settings["contact"];

export type ShopCopy = {
  notes: Record<NoteKey, string>;
  contact: Record<ContactKey, string>;
};

/** The copy from `lib/config.ts`, for a shop with no API configured. */
export const fallbackCopy: ShopCopy = { notes, contact };

const blank = <K extends string>(r: Record<K, string | null>): Record<K, string> =>
  Object.fromEntries(Object.entries(r).map(([k, v]) => [k, typeof v === "string" ? v.trim() : ""])) as Record<K, string>;

/** The admin's settings as page copy: null and whitespace become "", for a render site to leave out. */
export function copyFromSettings(s: Pick<Settings, "notes" | "contact">): ShopCopy {
  return { notes: blank(s.notes), contact: blank(s.contact) };
}

/** Every note and contact field empty: what a page shows when the settings could not be read. */
export const emptyCopy: ShopCopy = copyFromSettings({
  notes: Object.fromEntries(Object.keys(notes).map((k) => [k, null])) as Settings["notes"],
  contact: Object.fromEntries(Object.keys(contact).map((k) => [k, null])) as Settings["contact"],
});

/** Joins the parts that have text with " · ", so an empty setting leaves no stray separator. */
export function joinCopy(...parts: (string | null | undefined)[]): string {
  return parts.filter((p): p is string => !!p && p.trim() !== "").join(" · ");
}
