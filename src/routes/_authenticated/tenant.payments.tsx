import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Wallet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, Field, PageHeader, Panel, RouteError, RouteNotFound } from "@/components/page-bits";
import { StatusBadge } from "@/components/status-badge";
import { supabase } from "@/integrations/supabase/client";
import { myLeasesQuery, paymentsQuery } from "@/lib/queries";
import { formatDay, peso } from "@/lib/format";
import { PAYMENT_METHODS, activeLease, tenantPaymentRow } from "@/lib/rent-rules";

export const Route = createFileRoute("/_authenticated/tenant/payments")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(paymentsQuery),
      context.queryClient.ensureQueryData(myLeasesQuery),
    ]),
  head: () => ({ meta: [{ title: "Payments — RentPulse" }, { name: "robots", content: "noindex" }] }),
  component: TenantPaymentsPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

type Method = (typeof PAYMENT_METHODS)[number];

function TenantPaymentsPage() {
  const { data: payments } = useSuspenseQuery(paymentsQuery);
  const { data: leases } = useSuspenseQuery(myLeasesQuery);
  const lease = activeLease(leases);
  const [open, setOpen] = useState(false);

  return (
    <>
      <PageHeader
        title="Payments"
        description={
          lease
            ? "Your rent payment history. Payments you submit stay Pending until your landlord verifies them."
            : "You can pay rent here once your landlord assigns you an active lease."
        }
      >
        <Button onClick={() => setOpen(true)} disabled={!lease}>
          <Wallet aria-hidden="true" />
          Pay Rent
        </Button>
      </PageHeader>

      <Panel title="Payment History">
        {payments.length === 0 ? (
          <EmptyState title="No payments yet" hint="Payments you submit or your landlord records will appear here." />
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

      <Dialog open={open} onOpenChange={setOpen}>
        {open && lease ? (
          <PayRentForm
            leaseId={lease.lease_id}
            rent={Number(lease.rent_amount)}
            propertyName={lease.properties?.property_name ?? "your unit"}
            onDone={() => setOpen(false)}
          />
        ) : null}
      </Dialog>
    </>
  );
}

function PayRentForm({
  leaseId,
  rent,
  propertyName,
  onDone,
}: {
  leaseId: string;
  rent: number;
  propertyName: string;
  onDone: () => void;
}) {
  const queryClient = useQueryClient();
  const [method, setMethod] = useState<Method>("GCash");

  const pay = useMutation({
    mutationFn: async (form: FormData) => {
      const amount = Number(form.get("amount"));
      if (!Number.isFinite(amount) || amount <= 0) throw new Error("Enter the amount you paid.");
      const row = tenantPaymentRow({
        leaseId,
        amount,
        method,
        reference: String(form.get("reference_number") ?? ""),
        today: new Date(),
      });
      const { error } = await supabase.from("payments").insert(row);
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      toast.success("Payment submitted. Your landlord will verify it.");
      await queryClient.invalidateQueries({ queryKey: ["data"] });
      onDone();
    },
    onError: (e) => toast.error(e.message),
  });

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    pay.mutate(new FormData(e.currentTarget));
  }

  const needsReference = method !== "Cash";

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Pay Rent</DialogTitle>
        <DialogDescription>
          Submit your payment for {propertyName}. It stays Pending until your landlord verifies it.
        </DialogDescription>
      </DialogHeader>
      <form onSubmit={submit} className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Amount paid (₱)" htmlFor="rent-amount">
            <Input id="rent-amount" name="amount" type="number" inputMode="decimal" min={1} step="0.01" defaultValue={rent} required />
          </Field>
          <Field label="Method" htmlFor="rent-method">
            <Select value={method} onValueChange={(v) => setMethod(PAYMENT_METHODS.find((m) => m === v) ?? "GCash")}>
              <SelectTrigger id="rent-method">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAYMENT_METHODS.map((m) => (
                  <SelectItem key={m} value={m}>
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
        <Field label={needsReference ? "Reference number" : "Reference number (optional for cash)"} htmlFor="rent-ref">
          <Input id="rent-ref" name="reference_number" placeholder="e.g. GC-7001245893" maxLength={80} required={needsReference} />
        </Field>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" disabled={pay.isPending}>
            {pay.isPending ? "Submitting…" : "Submit payment"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
