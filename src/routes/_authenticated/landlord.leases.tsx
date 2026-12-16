import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, Field, PageHeader, Panel, RouteError, RouteNotFound } from "@/components/page-bits";
import { StatusBadge } from "@/components/status-badge";
import { supabase } from "@/integrations/supabase/client";
import { leasesQuery, propertiesQuery, tenantsQuery } from "@/lib/queries";
import { formatDay, fullName, peso, toDay } from "@/lib/format";
import { LEASE_STATUSES, leasableProperties } from "@/lib/rent-rules";

type LeaseRow = Awaited<ReturnType<NonNullable<typeof leasesQuery.queryFn>>>[number];

export const Route = createFileRoute("/_authenticated/landlord/leases")({
  // ?tenant=<id> opens Create Lease with that tenant chosen (from Add Tenant → registered tenant).
  validateSearch: (s: Record<string, unknown>): { tenant?: string } =>
    typeof s["tenant"] === "string" ? { tenant: s["tenant"] } : {},
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(leasesQuery),
      context.queryClient.ensureQueryData(propertiesQuery),
      context.queryClient.ensureQueryData(tenantsQuery),
    ]),
  head: () => ({
    meta: [
      { title: "Leases | RentPulse" },
      { name: "description", content: "Create leases and keep tenant lease statuses up to date." },
      { property: "og:title", content: "Leases | RentPulse" },
      { property: "og:description", content: "Create leases and keep tenant lease statuses up to date." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LeasesPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function LeasesPage() {
  const { data: leases } = useSuspenseQuery(leasesQuery);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [manualOpen, setManualOpen] = useState(false);
  const [updating, setUpdating] = useState<LeaseRow | null>(null);
  const open = manualOpen || Boolean(search.tenant);

  function setOpen(next: boolean) {
    setManualOpen(next);
    if (!next && search.tenant) void navigate({ to: ".", search: {}, replace: true });
  }

  return (
    <>
      <PageHeader title="Leases" description="Contracts linking each tenant to a property.">
        <Button onClick={() => setOpen(true)}>
          <Plus aria-hidden="true" />
          Create Lease
        </Button>
      </PageHeader>

      <Panel>
        {leases.length === 0 ? (
          <EmptyState title="No leases yet" hint="Create a lease to assign a tenant to a vacant property." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tenant</TableHead>
                <TableHead>Property</TableHead>
                <TableHead>Start Date</TableHead>
                <TableHead>End Date</TableHead>
                <TableHead className="text-right">Rent Amount</TableHead>
                <TableHead className="text-right">Security Deposit</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-16">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {leases.map((l) => (
                <TableRow key={l.lease_id}>
                  <TableCell className="font-medium whitespace-nowrap text-foreground">{fullName(l.tenants)}</TableCell>
                  <TableCell className="min-w-44">{l.properties?.property_name}</TableCell>
                  <TableCell className="whitespace-nowrap">{formatDay(l.start_date)}</TableCell>
                  <TableCell className="whitespace-nowrap">{formatDay(l.end_date)}</TableCell>
                  <TableCell className="text-right font-medium tabular-nums">{peso(l.rent_amount)}</TableCell>
                  <TableCell className="text-right tabular-nums">{peso(l.security_deposit)}</TableCell>
                  <TableCell>
                    <StatusBadge status={l.lease_status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Update status for ${fullName(l.tenants)}`}
                      onClick={() => setUpdating(l)}
                    >
                      <Pencil aria-hidden="true" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>

      <Dialog open={open} onOpenChange={setOpen}>
        {open ? <LeaseForm initialTenantId={search.tenant ?? ""} onDone={() => setOpen(false)} /> : null}
      </Dialog>

      <Dialog open={updating !== null} onOpenChange={(next) => !next && setUpdating(null)}>
        {updating ? (
          <LeaseStatusForm key={updating.lease_id} lease={updating} onDone={() => setUpdating(null)} />
        ) : null}
      </Dialog>
    </>
  );
}

function LeaseStatusForm({ lease, onDone }: { lease: LeaseRow; onDone: () => void }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState(lease.lease_status);

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("leases")
        .update({ lease_status: status })
        .eq("lease_id", lease.lease_id);
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      toast.success("Lease status updated");
      await queryClient.invalidateQueries({ queryKey: ["data"] });
      onDone();
    },
    onError: (e) => toast.error(e.message),
  });

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    save.mutate();
  }

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Update Lease Status</DialogTitle>
        <DialogDescription>
          {fullName(lease.tenants)} · {lease.properties?.property_name}
        </DialogDescription>
      </DialogHeader>
      <form onSubmit={submit} className="grid gap-4">
        <p className="text-sm text-muted-foreground">
          Activating a lease marks its property Occupied. Changing an active lease to another status marks the
          property Vacant when no other active lease remains.
        </p>
        <Field label="Lease status" htmlFor="lease-status-update">
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger id="lease-status-update">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LEASE_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" disabled={save.isPending || status === lease.lease_status}>
            {save.isPending ? "Saving…" : "Save status"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

function LeaseForm({ initialTenantId, onDone }: { initialTenantId: string; onDone: () => void }) {
  const queryClient = useQueryClient();
  const { data: properties } = useSuspenseQuery(propertiesQuery);
  const { data: tenants } = useSuspenseQuery(tenantsQuery);
  const vacant = leasableProperties(properties);

  const [tenantId, setTenantId] = useState(() =>
    tenants.some((t) => t.tenant_id === initialTenantId) ? initialTenantId : "",
  );
  const [propertyId, setPropertyId] = useState("");
  const [status, setStatus] = useState("Active");
  const [rent, setRent] = useState("");
  const [deposit, setDeposit] = useState("");

  const today = new Date();
  const nextYear = new Date(today.getFullYear() + 1, today.getMonth(), today.getDate() - 1);

  function pickProperty(id: string) {
    setPropertyId(id);
    const property = vacant.find((p) => p.property_id === id);
    if (property) {
      setRent(String(property.monthly_rent));
      setDeposit(String(Number(property.monthly_rent) * 2));
    }
  }

  const save = useMutation({
    mutationFn: async (form: FormData) => {
      if (!tenantId) throw new Error("Choose a tenant.");
      if (!propertyId) throw new Error("Choose a vacant property.");
      const start = String(form.get("start_date"));
      const end = String(form.get("end_date"));
      if (end <= start) throw new Error("The end date must be after the start date.");
      const { error } = await supabase.from("leases").insert({
        tenant_id: tenantId,
        property_id: propertyId,
        start_date: start,
        end_date: end,
        rent_amount: Number(rent),
        security_deposit: Number(deposit || 0),
        lease_status: status,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      toast.success(
        status === "Active" ? "Lease created — property marked Occupied" : "Lease created",
      );
      await queryClient.invalidateQueries({ queryKey: ["data"] });
      onDone();
    },
    onError: (e) => toast.error(e.message),
  });

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    save.mutate(new FormData(e.currentTarget));
  }

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Create Lease</DialogTitle>
        <DialogDescription>
          Only vacant properties can be leased. An Active lease marks the property Occupied.
        </DialogDescription>
      </DialogHeader>
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Tenant" htmlFor="l-tenant">
          <Select value={tenantId} onValueChange={setTenantId}>
            <SelectTrigger id="l-tenant">
              <SelectValue placeholder="Choose a tenant" />
            </SelectTrigger>
            <SelectContent>
              {tenants.map((t) => (
                <SelectItem key={t.tenant_id} value={t.tenant_id}>
                  {t.first_name} {t.last_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Property (vacant only)" htmlFor="l-property">
          <Select value={propertyId} onValueChange={pickProperty} disabled={vacant.length === 0}>
            <SelectTrigger id="l-property">
              <SelectValue placeholder={vacant.length === 0 ? "No vacant properties" : "Choose a vacant property"} />
            </SelectTrigger>
            <SelectContent>
              {vacant.map((p) => (
                <SelectItem key={p.property_id} value={p.property_id}>
                  {p.property_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Start date" htmlFor="l-start">
            <Input id="l-start" name="start_date" type="date" defaultValue={toDay(today)} required />
          </Field>
          <Field label="End date" htmlFor="l-end">
            <Input id="l-end" name="end_date" type="date" defaultValue={toDay(nextYear)} required />
          </Field>
          <Field label="Rent amount (₱)" htmlFor="l-rent">
            <Input id="l-rent" type="number" inputMode="decimal" min={0} step="0.01" value={rent} onChange={(e) => setRent(e.target.value)} required />
          </Field>
          <Field label="Security deposit (₱)" htmlFor="l-deposit">
            <Input id="l-deposit" type="number" inputMode="decimal" min={0} step="0.01" value={deposit} onChange={(e) => setDeposit(e.target.value)} required />
          </Field>
        </div>
        <Field label="Status" htmlFor="l-status">
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger id="l-status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Active">Active</SelectItem>
              <SelectItem value="Pending">Pending</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" disabled={save.isPending}>
            {save.isPending ? "Saving…" : "Create lease"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
