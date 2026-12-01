import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { EmptyState, PageHeader, Panel, RouteError, RouteNotFound } from "@/components/page-bits";
import { StatusBadge } from "@/components/status-badge";
import { myLeasesQuery, portalQuery } from "@/lib/queries";
import { formatDay, fullName, peso } from "@/lib/format";
import { activeLease } from "@/lib/rent-rules";

export const Route = createFileRoute("/_authenticated/tenant/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(myLeasesQuery),
  head: () => ({ meta: [{ title: "My Lease — RentPulse" }, { name: "robots", content: "noindex" }] }),
  component: MyLeasePage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm font-semibold break-words text-foreground">{value}</dd>
    </div>
  );
}

function MyLeasePage() {
  const { data: portal } = useSuspenseQuery(portalQuery);
  const { data: leases } = useSuspenseQuery(myLeasesQuery);
  const lease = activeLease(leases);
  const property = lease?.properties;
  const landlord = property?.landlords;

  return (
    <>
      <PageHeader
        title={`Hello, ${portal.tenant?.first_name ?? "there"}`}
        description="Your current lease and who to contact about it."
      />

      {lease ? (
        <div className="grid gap-6">
          <Panel title="My Lease" action={<StatusBadge status={lease.lease_status} />}>
            <div className="p-5">
              <h3 className="text-xl font-bold text-foreground">{property?.property_name ?? "—"}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{property?.address ?? "—"}</p>
              <dl className="mt-5 grid gap-5 border-t border-border pt-5 sm:grid-cols-2 lg:grid-cols-3">
                <Detail label="Property type" value={property?.property_type ?? "—"} />
                <Detail label="Lease start" value={formatDay(lease.start_date)} />
                <Detail label="Lease end" value={formatDay(lease.end_date)} />
                <Detail label="Monthly rent" value={peso(lease.rent_amount)} />
                <Detail label="Security deposit" value={peso(lease.security_deposit)} />
                <Detail label="Lease status" value={lease.lease_status} />
              </dl>
            </div>
          </Panel>

          <Panel title="Landlord">
            <dl className="grid gap-5 p-5 sm:grid-cols-2">
              <Detail label="Name" value={fullName(landlord)} />
              <Detail label="Phone number" value={landlord?.phone_number || "—"} />
            </dl>
          </Panel>
        </div>
      ) : (
        <Panel title="My Lease">
          <EmptyState
            title="No active lease assigned yet"
            hint="Once your landlord sets up a lease for you, its details will appear here."
          />
        </Panel>
      )}
    </>
  );
}
