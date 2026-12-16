import { parseDay, toDay } from "./format";

export const PROPERTY_TYPES = ["Apartment", "Condo", "House", "Commercial"] as const;
export const PROPERTY_STATUSES = ["Vacant", "Occupied", "Maintenance"] as const;
export const LEASE_STATUSES = ["Active", "Pending", "Expired", "Terminated"] as const;
export const PAYMENT_METHODS = ["GCash", "Maya", "Bank Transfer", "Cash"] as const;
export const PAYMENT_STATUSES = ["Paid", "Pending", "Overdue"] as const;

type PaymentLike = { payment_date: string; amount_paid: number; payment_status: string };
type LeaseLike = { end_date: string; lease_status: string };

/** Only vacant properties can be picked for a new lease. */
export function leasableProperties<T extends { status: string }>(properties: T[]): T[] {
  return properties.filter((p) => p.status === "Vacant");
}

/** A property becomes Occupied when an Active lease is created on it. */
export function propertyStatusAfterLease(currentStatus: string, leaseStatus: string): string {
  return leaseStatus === "Active" ? "Occupied" : currentStatus;
}

/** Rent collected = Paid payments dated in the same calendar month as `today`. */
export function monthlyRentCollected(payments: PaymentLike[], today: Date): number {
  const month = toDay(today).slice(0, 7);
  return payments
    .filter((p) => p.payment_status === "Paid" && p.payment_date.startsWith(month))
    .reduce((sum, p) => sum + Number(p.amount_paid), 0);
}

/** Overdue balance = total of all payments marked Overdue. */
export function overdueBalance(payments: PaymentLike[]): number {
  return payments
    .filter((p) => p.payment_status === "Overdue")
    .reduce((sum, p) => sum + Number(p.amount_paid), 0);
}

/** Active leases ending within `days` days from `today`, soonest first. */
export function upcomingExpirations<T extends LeaseLike>(leases: T[], today: Date, days = 60): T[] {
  const start = toDay(today);
  const limit = new Date(today.getFullYear(), today.getMonth(), today.getDate() + days);
  const end = toDay(limit);
  return leases
    .filter((l) => l.lease_status === "Active" && l.end_date >= start && l.end_date <= end)
    .sort((a, b) => a.end_date.localeCompare(b.end_date));
}

export function daysUntil(day: string, today: Date): number {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((parseDay(day).getTime() - start.getTime()) / 86_400_000);
}

type PaymentMethod = (typeof PAYMENT_METHODS)[number];

/** The lease a tenant is currently on: the Active one, if any. */
export function activeLease<T extends { lease_status: string }>(leases: T[]): T | undefined {
  return leases.find((l) => l.lease_status === "Active");
}

/** A payment a tenant submits is always saved as Pending until the landlord verifies it. */
export function tenantPaymentRow(input: {
  leaseId: string;
  amount: number;
  method: PaymentMethod;
  reference: string;
  today: Date;
}) {
  return {
    lease_id: input.leaseId,
    payment_date: toDay(input.today),
    amount_paid: input.amount,
    payment_method: input.method,
    payment_status: "Pending" as const,
    reference_number: input.reference.trim(),
  };
}

/** Only Pending payments can be marked as Paid by the landlord. */
export function canMarkAsPaid(paymentStatus: string): boolean {
  return paymentStatus === "Pending";
}

/** Tenants who have their own login (a landlord-added walk-in has no user yet). */
export function registeredTenants<T extends { user_id: string | null }>(tenants: readonly T[]): T[] {
  return tenants.filter((t) => t.user_id !== null);
}

/** Only walk-in tenants without lease history can be deleted from the directory. */
export function canDeleteTenant(tenant: { user_id: string | null; leases: readonly unknown[] }): boolean {
  return tenant.user_id === null && tenant.leases.length === 0;
}
