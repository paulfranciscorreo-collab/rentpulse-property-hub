import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Building2, FileText, LayoutDashboard, Users, Wallet } from "lucide-react";
import { PortalShell, type PortalNavItem } from "@/components/portal-shell";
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
] satisfies PortalNavItem[];

function LandlordLayout() {
  const { data: portal } = useSuspenseQuery(portalQuery);
  const landlord = portal.landlord;

  return (
    <PortalShell
      navLabel="Landlord portal"
      nav={NAV}
      name={landlord ? `${landlord.first_name} ${landlord.last_name}` : "Landlord"}
      role="Landlord"
      email={landlord?.email ?? ""}
    >
      <Outlet />
    </PortalShell>
  );
}
