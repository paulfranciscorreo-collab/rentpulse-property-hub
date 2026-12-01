import type { ReactNode } from "react";
import { Link, type LinkProps } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import { Logo } from "@/components/logo";
import { SignOutButton } from "@/components/sign-out-button";

export type PortalNavItem = {
  to: NonNullable<LinkProps["to"]>;
  label: string;
  icon: LucideIcon;
  exact: boolean;
};

/** The one layout both portals share: left sidebar, with the user and Sign out pinned at the bottom. */
export function PortalShell({
  navLabel,
  nav,
  name,
  role,
  email,
  children,
}: {
  navLabel: string;
  nav: ReadonlyArray<PortalNavItem>;
  name: string;
  role: "Landlord" | "Tenant";
  email: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background md:grid md:grid-cols-[15.5rem_minmax(0,1fr)]">
      <aside className="border-b border-border bg-card md:sticky md:top-0 md:flex md:h-screen md:flex-col md:border-b-0 md:border-r">
        <div className="flex h-16 items-center justify-between px-4 md:px-5">
          <Logo />
          <SignOutButton className="md:hidden" />
        </div>
        <nav
          aria-label={navLabel}
          className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-1 md:flex-col md:overflow-visible md:pb-0 md:pt-2"
        >
          {nav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: item.exact }}
              className="flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              activeProps={{ className: "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground" }}
            >
              <item.icon className="size-4 shrink-0" aria-hidden="true" />
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="hidden border-t border-border p-4 md:block" data-testid="portal-user">
          <p className="truncate text-sm font-semibold text-foreground">{name}</p>
          <p className="text-xs font-medium text-muted-foreground">{role}</p>
          <p className="truncate text-xs text-muted-foreground">{email}</p>
          <SignOutButton className="-ml-2 mt-2" />
        </div>
      </aside>

      <main className="min-w-0 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
