/**
 * The public site's pages, in the owner's order (Dec 2026). Kept out of
 * `site-nav.tsx` because that is a client module, and the footer, a server
 * component, cannot read plain values from one.
 */
export const SITE_LINKS = [
  { href: "/home", label: "Home" },
  { href: "/about", label: "About us" },
  { href: "/pricing", label: "Pricing" },
  { href: "/contact", label: "Contact us" },
] as const;
