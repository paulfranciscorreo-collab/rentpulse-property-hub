import { useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, Field, PageHeader, Panel, RouteError, RouteNotFound } from "@/components/page-bits";
import { supabase } from "@/integrations/supabase/client";
import { tenantsQuery } from "@/lib/queries";
import { canDeleteTenant, registeredTenants } from "@/lib/rent-rules";

export const Route = createFileRoute("/_authenticated/landlord/tenants")({
  loader: ({ context }) => context.queryClient.ensureQueryData(tenantsQuery),
  head: () => ({
    meta: [
      { title: "Tenants | RentPulse" },
      { name: "description", content: "Manage tenant contact records and unit assignments." },
      { property: "og:title", content: "Tenants | RentPulse" },
      { property: "og:description", content: "Manage tenant contact records and unit assignments." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TenantsPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function TenantsPage() {
  const queryClient = useQueryClient();
  const { data: tenants } = useSuspenseQuery(tenantsQuery);
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState<TenantRow | null>(null);

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase
        .from("tenants")
        .delete()
        .eq("tenant_id", id)
        .select("tenant_id")
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) throw new Error("The tenant was not deleted. Only walk-in tenants without lease history can be deleted.");
    },
    onSuccess: async () => {
      toast.success("Tenant deleted");
      setDeleting(null);
      await queryClient.invalidateQueries({ queryKey: ["data"] });
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <>
      <PageHeader title="Tenants" description="Contact details and the unit each tenant is assigned to.">
        <Button onClick={() => setOpen(true)}>
          <Plus aria-hidden="true" />
          Add Tenant
        </Button>
      </PageHeader>

      <Panel>
        {tenants.length === 0 ? (
          <EmptyState title="No tenants yet" hint="Add a tenant, then create a lease to assign a unit." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Phone Number</TableHead>
                <TableHead>Emergency Contact</TableHead>
                <TableHead>Assigned Unit</TableHead>
                <TableHead className="w-16">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tenants.map((t) => {
                const units = t.leases
                  .filter((l) => l.lease_status === "Active")
                  .map((l) => l.properties?.property_name)
                  .filter(Boolean);
                const name = `${t.first_name} ${t.last_name}`;
                const deletable = canDeleteTenant(t);
                const reason = t.user_id
                  ? "Registered tenant accounts cannot be deleted"
                  : t.leases.length > 0
                    ? "Tenants with lease history cannot be deleted"
                    : `Delete ${name}`;
                return (
                  <TableRow key={t.tenant_id}>
                    <TableCell className="font-medium whitespace-nowrap text-foreground">{name}</TableCell>
                    <TableCell>{t.email}</TableCell>
                    <TableCell className="whitespace-nowrap">{t.phone_number || "—"}</TableCell>
                    <TableCell className="min-w-48 text-muted-foreground">{t.emergency_contact || "—"}</TableCell>
                    <TableCell>
                      {units.length > 0 ? (
                        <span className="font-medium text-foreground">{units.join(", ")}</span>
                      ) : (
                        <span className="text-muted-foreground">Unassigned</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        aria-label={`Delete ${name}`}
                        title={reason}
                        disabled={!deletable}
                        onClick={() => setDeleting(t)}
                      >
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Panel>

      <Dialog open={open} onOpenChange={setOpen}>
        {open ? <TenantForm onDone={() => setOpen(false)} /> : null}
      </Dialog>

      <AlertDialog open={deleting !== null} onOpenChange={(next) => !next && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {deleting?.first_name} {deleting?.last_name}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes this walk-in tenant’s contact record. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={remove.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (deleting) remove.mutate(deleting.tenant_id);
              }}
            >
              {remove.isPending ? "Deleting…" : "Delete tenant"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function TenantForm({ onDone }: { onDone: () => void }) {
  const { data: tenants } = useSuspenseQuery(tenantsQuery);
  const registered = registeredTenants(tenants);
  const [mode, setMode] = useState<string>(registered.length > 0 ? "registered" : "walkin");
  // Kept here so the choice survives switching between the two tabs.
  const [tenantId, setTenantId] = useState("");

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Add Tenant</DialogTitle>
        <DialogDescription>
          Pick a tenant who already has a RentPulse account, or enter a walk-in tenant by email.
        </DialogDescription>
      </DialogHeader>
      <Tabs value={mode} onValueChange={setMode}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="registered">Registered tenant</TabsTrigger>
          <TabsTrigger value="walkin">Walk-in tenant</TabsTrigger>
        </TabsList>
        <TabsContent value="registered">
          <RegisteredTenantPicker registered={registered} tenantId={tenantId} onPick={setTenantId} onDone={onDone} />
        </TabsContent>
        <TabsContent value="walkin">
          <WalkInTenantForm onDone={onDone} />
        </TabsContent>
      </Tabs>
    </DialogContent>
  );
}

type TenantRow = Awaited<ReturnType<NonNullable<typeof tenantsQuery.queryFn>>>[number];

function RegisteredTenantPicker({
  registered,
  tenantId,
  onPick,
  onDone,
}: {
  registered: TenantRow[];
  tenantId: string;
  onPick: (id: string) => void;
  onDone: () => void;
}) {
  const navigate = useNavigate();
  const picked = registered.find((t) => t.tenant_id === tenantId);

  return (
    <div className="mt-4 grid gap-4">
      <Field label="Registered tenant account" htmlFor="t-registered">
        <Select value={tenantId} onValueChange={onPick} disabled={registered.length === 0}>
          <SelectTrigger id="t-registered">
            <SelectValue
              placeholder={registered.length === 0 ? "No registered tenants yet" : "Choose a registered tenant"}
            />
          </SelectTrigger>
          <SelectContent>
            {registered.map((t) => (
              <SelectItem key={t.tenant_id} value={t.tenant_id}>
                {t.first_name} {t.last_name} — {t.email}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      {picked ? (
        <dl className="grid gap-1 rounded-lg border border-border bg-accent px-4 py-3 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Email</dt>
            <dd className="min-w-0 truncate font-medium text-foreground">{picked.email}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Phone</dt>
            <dd className="font-medium text-foreground">{picked.phone_number || "—"}</dd>
          </div>
        </dl>
      ) : null}
      <p className="text-sm text-muted-foreground">
        Registered tenants are already in your directory, so the next step is assigning them a unit with a lease.
      </p>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button
          type="button"
          disabled={!picked}
          onClick={() => void navigate({ to: "/landlord/leases", search: { tenant: tenantId } })}
        >
          Continue to lease
        </Button>
      </DialogFooter>
    </div>
  );
}

function WalkInTenantForm({ onDone }: { onDone: () => void }) {
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: async (form: FormData) => {
      const { error } = await supabase.from("tenants").insert({
        first_name: String(form.get("first_name")).trim(),
        last_name: String(form.get("last_name")).trim(),
        email: String(form.get("email")).trim().toLowerCase(),
        phone_number: String(form.get("phone_number")).trim(),
        emergency_contact: String(form.get("emergency_contact")).trim(),
      });
      if (error) {
        throw new Error(
          error.code === "23505" ? "A tenant with this email already exists." : error.message,
        );
      }
    },
    onSuccess: async () => {
      toast.success("Tenant added");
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
    <form onSubmit={submit} className="mt-4 grid gap-4">
      <p className="text-sm text-muted-foreground">
        If the tenant later signs up with this email, their account links to this record.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="First name" htmlFor="t-first">
          <Input id="t-first" name="first_name" required maxLength={60} />
        </Field>
        <Field label="Last name" htmlFor="t-last">
          <Input id="t-last" name="last_name" required maxLength={60} />
        </Field>
      </div>
      <Field label="Email" htmlFor="t-email">
        <Input id="t-email" name="email" type="email" required maxLength={200} />
      </Field>
      <Field label="Phone number" htmlFor="t-phone">
        <Input id="t-phone" name="phone_number" type="tel" placeholder="+63 917 123 4567" required maxLength={30} />
      </Field>
      <Field label="Emergency contact" htmlFor="t-emergency">
        <Input id="t-emergency" name="emergency_contact" placeholder="Name, relationship and phone" maxLength={200} />
      </Field>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? "Saving…" : "Add tenant"}
        </Button>
      </DialogFooter>
    </form>
  );
}
