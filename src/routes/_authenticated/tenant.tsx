import { createFileRoute, Link, Outlet, redirect } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { FileText, Wallet } from "lucide-react";
import { Logo } from "@/components/logo";
import { SignOutButton } from "@/components/sign-out-button";
import { RouteError, RouteNotFound } from "@/components/page-bits";
import { portalQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/tenant")({
  beforeLoad: async ({ context }) => {
    const portal = await context.queryClient.ensureQueryData(portalQuery);
    if (portal.role === "landlord") throw redirect({ to: "/landlord" });
    if (portal.role !== "tenant") throw redirect({ to: "/auth" });
  },
  head: () => ({ meta: [{ title: "Tenant portal — RentPulse" }, { name: "robots", content: "noindex" }] }),
  component: TenantLayout,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const NAV = [
  { to: "/tenant", label: "My Lease", icon: FileText, exact: true },
  { to: "/tenant/payments", label: "Payments", icon: Wallet, exact: false },
] as const;

function TenantLayout() {
  const { data: portal } = useSuspenseQuery(portalQuery);
  const tenant = portal.tenant;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <Logo />
          <div className="flex min-w-0 items-center gap-3">
            <span className="hidden truncate text-sm text-muted-foreground sm:inline">{tenant?.email}</span>
            <SignOutButton />
          </div>
        </div>
        <nav aria-label="Tenant portal" className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4 pb-3 sm:px-6">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: item.exact }}
              className="flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              activeProps={{ className: "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground" }}
            >
              <item.icon className="size-4 shrink-0" aria-hidden="true" />
              {item.label}
            </Link>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}
