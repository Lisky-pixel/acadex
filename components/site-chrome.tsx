import Link from "next/link";
import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { HOME_PATH } from "@/lib/auth/routes";
import type { Role } from "@/lib/generated/prisma/client";
import { cn } from "@/lib/utils";

const DEV_SERVICES = [
  { name: "Mailpit", detail: "captured outbound email", href: "http://localhost:8025" },
  { name: "MinIO", detail: "document storage console", href: "http://localhost:9001" },
];

/**
 * The floating glass bar on the public pages (home, pricing, about, contact,
 * help): the page scrolls beneath it. "Contact us" is always visible; on a
 * phone the other links give way to it, and the footer repeats them.
 */
export function SiteHeader({
  role,
  width = "max-w-6xl",
}: {
  /** The visitor's role when signed in, for a link back to their area. */
  role?: Role;
  width?: string;
}) {
  return (
    <header className="sticky top-3 z-40 px-3 sm:top-4 sm:px-6">
      <div
        className={cn(
          "glass glass-strong mx-auto flex h-14 w-full items-center justify-between gap-3 rounded-2xl px-4 sm:px-5",
          width,
        )}
      >
        <Brand />
        <nav aria-label="Site" className="flex items-center gap-1 sm:gap-2">
          <ThemeToggle className="mr-1" />
          <Button asChild variant="ghost" size="lg" className="hidden md:inline-flex">
            <Link href="/pricing">Pricing</Link>
          </Button>
          <Button asChild variant="ghost" size="lg" className="hidden md:inline-flex">
            <Link href="/about">About us</Link>
          </Button>
          <Button asChild variant="ghost" size="lg">
            <Link href="/contact">Contact us</Link>
          </Button>
          {role ? (
            <Button asChild size="lg" className="hidden sm:inline-flex">
              <Link href={HOME_PATH[role]}>Your dashboard</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" size="lg" className="hidden sm:inline-flex">
                <Link href="/login">Sign in</Link>
              </Button>
              <Button asChild size="lg" className="hidden sm:inline-flex">
                <Link href="/register">Get started</Link>
              </Button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

const FOOTER_LINKS = [
  { href: "/pricing", label: "Pricing" },
  { href: "/about", label: "About us" },
  { href: "/contact", label: "Contact us" },
  { href: "/help", label: "Help" },
];

export function SiteFooter({ width = "max-w-6xl" }: { width?: string }) {
  return (
    <footer>
      <div
        className={cn(
          "text-muted-foreground mx-auto flex w-full flex-wrap items-center justify-between gap-4 px-5 py-6 text-sm sm:px-8",
          width,
        )}
      >
        <span className="flex flex-wrap gap-x-4 gap-y-1">
          <span>Acadex · Academic Peer Review</span>
          {FOOTER_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="hover:text-foreground underline-offset-4 hover:underline"
            >
              {link.label}
            </Link>
          ))}
        </span>
        {process.env.NODE_ENV === "development" && (
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>Local services:</span>
            {DEV_SERVICES.map((service) => (
              <a
                key={service.name}
                href={service.href}
                target="_blank"
                rel="noreferrer"
                title={service.detail}
                className="hover:text-foreground underline underline-offset-4"
              >
                {service.name}
              </a>
            ))}
          </span>
        )}
      </div>
    </footer>
  );
}
