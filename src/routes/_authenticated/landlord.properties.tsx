import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Building2, Home, LayoutGrid, MapPin, Pencil, Plus, Rows3, Store, Trash2 } from "lucide-react";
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { EmptyState, Field, PageHeader, Panel, RouteError, RouteNotFound } from "@/components/page-bits";
import { StatusBadge } from "@/components/status-badge";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { portalQuery, propertiesQuery } from "@/lib/queries";
import { peso } from "@/lib/format";
import { PROPERTY_STATUSES, PROPERTY_TYPES } from "@/lib/rent-rules";

type Property = Tables<"properties">;

export const Route = createFileRoute("/_authenticated/landlord/properties")({
  loader: ({ context }) => context.queryClient.ensureQueryData(propertiesQuery),
  component: PropertiesPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function TypeIcon({ type, className }: { type: string; className?: string }) {
  const Icon = type === "House" ? Home : type === "Commercial" ? Store : Building2;
  return <Icon className={className} aria-hidden="true" />;
}

function PropertiesPage() {
  const queryClient = useQueryClient();
  const { data: properties } = useSuspenseQuery(propertiesQuery);
  const [view, setView] = useState("cards");
  const [editing, setEditing] = useState<Property | "new" | null>(null);
  const [deleting, setDeleting] = useState<Property | null>(null);

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("properties").delete().eq("property_id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      toast.success("Property deleted");
      setDeleting(null);
      await queryClient.invalidateQueries({ queryKey: ["data"] });
    },
    onError: (e) => toast.error(e.message),
  });

  const actions = (p: Property) => (
    <div className="flex shrink-0 gap-1">
      <Button variant="ghost" size="icon" aria-label={`Edit ${p.property_name}`} onClick={() => setEditing(p)}>
        <Pencil aria-hidden="true" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="text-destructive hover:text-destructive"
        aria-label={`Delete ${p.property_name}`}
        onClick={() => setDeleting(p)}
      >
        <Trash2 aria-hidden="true" />
      </Button>
    </div>
  );

  return (
    <>
      <PageHeader title="Properties" description="All units you manage, with rent and occupancy status.">
        <ToggleGroup
          type="single"
          variant="outline"
          value={view}
          onValueChange={(v) => v && setView(v)}
          aria-label="Choose view"
        >
          <ToggleGroupItem value="cards" aria-label="Card view">
            <LayoutGrid aria-hidden="true" />
          </ToggleGroupItem>
          <ToggleGroupItem value="table" aria-label="Table view">
            <Rows3 aria-hidden="true" />
          </ToggleGroupItem>
        </ToggleGroup>
        <Button onClick={() => setEditing("new")}>
          <Plus aria-hidden="true" />
          Add Property
        </Button>
      </PageHeader>

      {properties.length === 0 ? (
        <Panel>
          <EmptyState title="No properties yet" hint="Add your first property to get started." />
        </Panel>
      ) : view === "cards" ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {properties.map((p) => (
            <article key={p.property_id} className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-card">
              {p.image_url ? (
                <img src={p.image_url} alt="" loading="lazy" className="h-36 w-full object-cover" />
              ) : (
                <div className="flex h-24 items-center justify-center bg-accent text-primary">
                  <TypeIcon type={p.property_type} className="size-9 opacity-70" />
                </div>
              )}
              <div className="flex flex-1 flex-col p-5">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <h2 className="text-base font-bold leading-snug text-foreground">{p.property_name}</h2>
                  <StatusBadge status={p.status} />
                </div>
                <p className="mt-2 flex gap-1.5 text-sm text-muted-foreground">
                  <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>{p.address}</span>
                </p>
                <div className="mt-4 flex flex-1 items-end justify-between gap-3 border-t border-border pt-4">
                  <div>
                    <p className="text-xs text-muted-foreground">{p.property_type} · Monthly rent</p>
                    <p className="font-display text-lg font-bold tabular-nums text-foreground">
                      {peso(p.monthly_rent)}
                    </p>
                  </div>
                  {actions(p)}
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <Panel>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Property Name</TableHead>
                <TableHead>Address</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Monthly Rent</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-24">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {properties.map((p) => (
                <TableRow key={p.property_id}>
                  <TableCell className="font-medium text-foreground">{p.property_name}</TableCell>
                  <TableCell className="min-w-56 text-muted-foreground">{p.address}</TableCell>
                  <TableCell>{p.property_type}</TableCell>
                  <TableCell className="text-right font-medium tabular-nums">{peso(p.monthly_rent)}</TableCell>
                  <TableCell>
                    <StatusBadge status={p.status} />
                  </TableCell>
                  <TableCell>{actions(p)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Panel>
      )}

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        {editing !== null ? (
          <PropertyForm
            key={editing === "new" ? "new" : editing.property_id}
            property={editing === "new" ? null : editing}
            onDone={() => setEditing(null)}
          />
        ) : null}
      </Dialog>

      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleting?.property_name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This also removes every lease and payment recorded for this property. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={remove.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (deleting) remove.mutate(deleting.property_id);
              }}
            >
              {remove.isPending ? "Deleting…" : "Delete property"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function PropertyForm({ property, onDone }: { property: Property | null; onDone: () => void }) {
  const queryClient = useQueryClient();
  const { data: portal } = useSuspenseQuery(portalQuery);
  const [type, setType] = useState(property?.property_type ?? "Apartment");
  const [status, setStatus] = useState(property?.status ?? "Vacant");

  const save = useMutation({
    mutationFn: async (form: FormData) => {
      const landlordId = portal.landlord?.landlord_id;
      if (!landlordId) throw new Error("Your landlord record could not be found.");
      const rent = Number(form.get("monthly_rent"));
      if (!Number.isFinite(rent) || rent < 0) throw new Error("Enter a valid monthly rent.");
      const imageUrl = String(form.get("image_url") ?? "").trim();
      const values = {
        property_name: String(form.get("property_name")).trim(),
        address: String(form.get("address")).trim(),
        property_type: type,
        monthly_rent: rent,
        status,
        image_url: imageUrl || null,
      };
      const { error } = property
        ? await supabase.from("properties").update(values).eq("property_id", property.property_id)
        : await supabase.from("properties").insert({ ...values, landlord_id: landlordId });
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      toast.success(property ? "Property updated" : "Property added");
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
        <DialogTitle>{property ? "Edit Property" : "Add Property"}</DialogTitle>
        <DialogDescription>
          {property ? "Update the details of this property." : "Add a unit to your portfolio."}
        </DialogDescription>
      </DialogHeader>
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Property name" htmlFor="p-name">
          <Input id="p-name" name="property_name" defaultValue={property?.property_name ?? ""} required maxLength={120} />
        </Field>
        <Field label="Address" htmlFor="p-address">
          <Input id="p-address" name="address" defaultValue={property?.address ?? ""} required maxLength={250} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Type" htmlFor="p-type">
            <Select value={type} onValueChange={setType}>
              <SelectTrigger id="p-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PROPERTY_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Status" htmlFor="p-status">
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger id="p-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PROPERTY_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
        <Field label="Monthly rent (₱)" htmlFor="p-rent">
          <Input
            id="p-rent"
            name="monthly_rent"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            defaultValue={property?.monthly_rent ?? ""}
            required
          />
        </Field>
        <Field label="Photo link (optional)" htmlFor="p-image">
          <Input id="p-image" name="image_url" type="url" placeholder="https://" defaultValue={property?.image_url ?? ""} />
        </Field>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" disabled={save.isPending}>
            {save.isPending ? "Saving…" : property ? "Save changes" : "Add property"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
