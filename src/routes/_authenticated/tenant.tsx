import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { FileText, Wallet } from "lucide-react";
import { PortalShell, type PortalNavItem } from "@/components/portal-shell";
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
] satisfies PortalNavItem[];

function TenantLayout() {
  const { data: portal } = useSuspenseQuery(portalQuery);
  const tenant = portal.tenant;

  return (
    <PortalShell
      navLabel="Tenant portal"
      nav={NAV}
      name={tenant ? `${tenant.first_name} ${tenant.last_name}` : "Tenant"}
      role="Tenant"
      email={tenant?.email ?? ""}
    >
      <Outlet />
    </PortalShell>
  );
}
