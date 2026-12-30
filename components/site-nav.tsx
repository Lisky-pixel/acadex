"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { DropdownMenu } from "radix-ui";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SITE_LINKS } from "@/components/site-links";
import { cn } from "@/lib/utils";

type Account = { kind: "signed-in"; href: string } | { kind: "visitor" };

/**
 * The links in the public header. From `lg` up they sit in a row; below it
 * there is no room beside the wordmark, so they fold into a menu button
 * (three bars) that opens them, with the way in, in a small panel.
 */
export function SiteNav({ account }: { account: Account }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      {SITE_LINKS.map((link) => {
        const current = pathname === link.href;
        return (
          <Button
            key={link.href}
            asChild
            variant="ghost"
            size="lg"
            className={cn("hidden lg:inline-flex", current && "text-mark")}
          >
            <Link href={link.href} aria-current={current ? "page" : undefined}>
              {link.label}
            </Link>
          </Button>
        );
      })}

      {account.kind === "signed-in" ? (
        <Button asChild size="lg" className="hidden sm:inline-flex">
          <Link href={account.href}>Your dashboard</Link>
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

      <DropdownMenu.Root open={open} onOpenChange={setOpen} modal={false}>
        <DropdownMenu.Trigger
          aria-label={open ? "Close menu" : "Open menu"}
          className="hover:bg-accent focus-visible:ring-ring/50 data-[state=open]:bg-accent flex size-10 cursor-pointer items-center justify-center rounded-full transition-colors outline-none focus-visible:ring-3 lg:hidden"
        >
          {open ? (
            <X aria-hidden className="size-5" strokeWidth={1.75} />
          ) : (
            <Menu aria-hidden className="size-5" strokeWidth={1.75} />
          )}
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="end"
            sideOffset={14}
            className="bg-popover text-popover-foreground border-border data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-top-2 z-50 w-[min(18rem,calc(100vw-1.5rem))] rounded-2xl border p-2 shadow-lg"
          >
            {SITE_LINKS.map((link) => {
              const current = pathname === link.href;
              return (
                <DropdownMenu.Item key={link.href} asChild>
                  <Link
                    href={link.href}
                    aria-current={current ? "page" : undefined}
                    className={cn(
                      "data-highlighted:bg-accent flex items-center justify-between rounded-xl px-3.5 py-3 text-base font-medium outline-none select-none",
                      current && "text-mark",
                    )}
                  >
                    {link.label}
                    {current && <span aria-hidden className="bg-mark size-1.5 rounded-full" />}
                  </Link>
                </DropdownMenu.Item>
              );
            })}
            <DropdownMenu.Separator className="bg-border mx-2 my-2 h-px" />
            {account.kind === "signed-in" ? (
              <DropdownMenu.Item asChild>
                <Link
                  href={account.href}
                  className="bg-primary text-primary-foreground data-highlighted:bg-primary/90 flex items-center justify-center rounded-xl px-3.5 py-3 text-base font-medium outline-none select-none"
                >
                  Your dashboard
                </Link>
              </DropdownMenu.Item>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <DropdownMenu.Item asChild>
                  <Link
                    href="/login"
                    className="border-border data-highlighted:bg-accent flex items-center justify-center rounded-xl border px-3 py-3 text-base font-medium outline-none select-none"
                  >
                    Sign in
                  </Link>
                </DropdownMenu.Item>
                <DropdownMenu.Item asChild>
                  <Link
                    href="/register"
                    className="bg-primary text-primary-foreground data-highlighted:bg-primary/90 flex items-center justify-center rounded-xl px-3 py-3 text-base font-medium outline-none select-none"
                  >
                    Get started
                  </Link>
                </DropdownMenu.Item>
              </div>
            )}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </>
  );
}
