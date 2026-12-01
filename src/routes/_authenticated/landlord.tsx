import { createFileRoute, Link, Outlet, redirect } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Building2, FileText, LayoutDashboard, Users, Wallet } from "lucide-react";
import { Logo } from "@/components/logo";
import { SignOutButton } from "@/components/sign-out-button";
import { RouteError, RouteNotFound } from "@/components/page-bits";
import { portalQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/landlord")({
  beforeLoad: async ({ context }) => {
    const portal = await context.queryClient.ensureQueryData(portalQuery);
    if (portal.role === "tenant") throw redirect({ to: "/tenant" });
    if (portal.role !== "landlord") throw redirect({ to: "/auth" });
  },
  head: () => ({ meta: [{ title: "Landlord portal — RentPulse" }, { name: "robots", content: "noindex" }] }),
  component: LandlordLayout,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const NAV = [
  { to: "/landlord", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/landlord/properties", label: "Properties", icon: Building2, exact: false },
  { to: "/landlord/tenants", label: "Tenants", icon: Users, exact: false },
  { to: "/landlord/leases", label: "Leases", icon: FileText, exact: false },
  { to: "/landlord/payments", label: "Payments", icon: Wallet, exact: false },
] as const;

function LandlordLayout() {
  const { data: portal } = useSuspenseQuery(portalQuery);
  const landlord = portal.landlord;
  const name = landlord ? `${landlord.first_name} ${landlord.last_name}` : "Landlord";

  return (
    <div className="min-h-screen bg-background md:grid md:grid-cols-[15.5rem_minmax(0,1fr)]">
      <aside className="border-b border-border bg-card md:sticky md:top-0 md:flex md:h-screen md:flex-col md:border-b-0 md:border-r">
        <div className="flex h-16 items-center justify-between px-4 md:px-5">
          <Logo />
          <SignOutButton className="md:hidden" />
        </div>
        <nav
          aria-label="Landlord portal"
          className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-1 md:flex-col md:overflow-visible md:pb-0 md:pt-2"
        >
          {NAV.map((item) => (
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
        <div className="hidden border-t border-border p-4 md:block">
          <p className="truncate text-sm font-semibold text-foreground">{name}</p>
          <p className="truncate text-xs text-muted-foreground">{landlord?.email}</p>
          <SignOutButton className="-ml-2 mt-2" />
        </div>
      </aside>

      <main className="min-w-0 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
