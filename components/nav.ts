import type { Role } from "@/lib/generated/prisma/client";

export type NavItem = { href: string; label: string; current?: boolean };

const NAV = {
  // Participants: they submit papers and review each other's.
  USER: [
    { href: "/dashboard", label: "My papers" },
    { href: "/reviewer", label: "Reviews" },
    { href: "/help", label: "Help" },
  ],
  // Reviewer accounts from before conferences had participants.
  REVIEWER: [
    { href: "/dashboard", label: "My papers" },
    { href: "/reviewer", label: "Reviews" },
    { href: "/help", label: "Help" },
  ],
  ORGANISER: [
    { href: "/organiser", label: "Conferences" },
    { href: "/help", label: "Help" },
  ],
  ADMIN: [
    { href: "/admin", label: "Conferences" },
    { href: "/admin/users", label: "People" },
    { href: "/admin/invites", label: "Invitations" },
    { href: "/admin/billing", label: "Billing" },
    { href: "/admin/email", label: "Email" },
    { href: "/admin/activity", label: "Activity" },
  ],
} as const satisfies Record<Role, readonly NavItem[]>;

/** The header links for a role, with the page being viewed marked current. */
export function navFor(role: Role, current?: string): NavItem[] {
  return NAV[role].map((item) => ({ ...item, current: item.href === current }));
}
