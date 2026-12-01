import { createFileRoute, redirect } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { CalendarDays, MapPin } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Logo } from "@/components/logo";
import { SignOutButton } from "@/components/sign-out-button";
import { EmptyState, PageHeader, Panel, RouteError, RouteNotFound } from "@/components/page-bits";
import { StatusBadge } from "@/components/status-badge";
import { leasesQuery, paymentsQuery, portalQuery } from "@/lib/queries";
import { formatDay, peso } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/tenant")({
  beforeLoad: async ({ context }) => {
    const portal = await context.queryClient.ensureQueryData(portalQuery);
    if (portal.role === "landlord") throw redirect({ to: "/landlord" });
    if (portal.role !== "tenant") throw redirect({ to: "/auth" });
  },
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(leasesQuery),
      context.queryClient.ensureQueryData(paymentsQuery),
    ]),
  head: () => ({ meta: [{ title: "Tenant portal — RentPulse" }, { name: "robots", content: "noindex" }] }),
  component: TenantPortal,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-lg font-bold tabular-nums text-foreground">{value}</p>
    </div>
  );
}

function TenantPortal() {
  const { data: portal } = useSuspenseQuery(portalQuery);
  const { data: leases } = useSuspenseQuery(leasesQuery);
  const { data: payments } = useSuspenseQuery(paymentsQuery);
  const tenant = portal.tenant;

  const current = leases.find((l) => l.lease_status === "Active") ?? leases[0];
  const sum = (status: string) =>
    payments.filter((p) => p.payment_status === status).reduce((t, p) => t + Number(p.amount_paid), 0);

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
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <PageHeader
          title={`Hello, ${tenant?.first_name ?? "there"}`}
          description="Your lease details and rent payment history."
        />

        <Panel title="My Lease" {...(current ? { action: <StatusBadge status={current.lease_status} /> } : {})}>
          {current ? (
            <div className="p-5">
              <h3 className="text-xl font-bold text-foreground">{current.properties?.property_name}</h3>
              <p className="mt-1.5 flex gap-1.5 text-sm text-muted-foreground">
                <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{current.properties?.address}</span>
              </p>
              <p className="mt-1.5 flex gap-1.5 text-sm text-muted-foreground">
                <CalendarDays className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>
                  {formatDay(current.start_date)} to {formatDay(current.end_date)}
                </span>
              </p>
              <div className="mt-5 grid gap-5 border-t border-border pt-5 sm:grid-cols-2 lg:grid-cols-4">
                <Stat label="Monthly rent" value={peso(current.rent_amount)} />
                <Stat label="Security deposit" value={peso(current.security_deposit)} />
                <Stat label="Pending payments" value={peso(sum("Pending"))} />
                <Stat label="Overdue balance" value={peso(sum("Overdue"))} />
              </div>
            </div>
          ) : (
            <EmptyState
              title="No lease on file yet"
              hint="Once your landlord creates a lease for you, it will appear here."
            />
          )}
        </Panel>

        <Panel title="Payment History" className="mt-6">
          {payments.length === 0 ? (
            <EmptyState title="No payments yet" hint="Payments your landlord records will appear here." />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Payment Date</TableHead>
                  <TableHead className="text-right">Amount Paid</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Reference Number</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((p) => (
                  <TableRow key={p.payment_id}>
                    <TableCell className="whitespace-nowrap">{formatDay(p.payment_date)}</TableCell>
                    <TableCell className="text-right font-medium tabular-nums">{peso(p.amount_paid)}</TableCell>
                    <TableCell className="whitespace-nowrap">{p.payment_method}</TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {p.reference_number || "—"}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={p.payment_status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Panel>
      </main>
    </div>
  );
}
