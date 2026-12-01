import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** Who is signed in and which portal they belong to. */
export const portalQuery = queryOptions({
  queryKey: ["portal"],
  staleTime: 5 * 60_000,
  queryFn: async () => {
    const { data: auth } = await supabase.auth.getUser();
    const user = auth.user;
    if (!user) return { role: null, landlord: null, tenant: null } as const;

    const landlord = await supabase
      .from("landlords")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();
    if (landlord.error) throw new Error(landlord.error.message);
    if (landlord.data) return { role: "landlord", landlord: landlord.data, tenant: null } as const;

    const tenant = await supabase.from("tenants").select("*").eq("user_id", user.id).maybeSingle();
    if (tenant.error) throw new Error(tenant.error.message);
    if (tenant.data) return { role: "tenant", landlord: null, tenant: tenant.data } as const;

    return { role: null, landlord: null, tenant: null } as const;
  },
});

export const propertiesQuery = queryOptions({
  queryKey: ["data", "properties"],
  queryFn: async () => {
    const { data, error } = await supabase.from("properties").select("*").order("property_name");
    if (error) throw new Error(error.message);
    return data;
  },
});

export const tenantsQuery = queryOptions({
  queryKey: ["data", "tenants"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("tenants")
      .select("*, leases(lease_status, properties(property_name))")
      .order("last_name");
    if (error) throw new Error(error.message);
    return data;
  },
});

export const leasesQuery = queryOptions({
  queryKey: ["data", "leases"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("leases")
      .select("*, tenants(first_name, last_name), properties(property_name, address)")
      .order("end_date");
    if (error) throw new Error(error.message);
    return data;
  },
});

export const paymentsQuery = queryOptions({
  queryKey: ["data", "payments"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("payments")
      .select(
        "*, leases(lease_id, tenants(first_name, last_name), properties(property_name, address))",
      )
      .order("payment_date", { ascending: false });
    if (error) throw new Error(error.message);
    return data;
  },
});

/** The signed-in tenant's leases, with the property and its landlord's contact details. */
export const myLeasesQuery = queryOptions({
  queryKey: ["data", "my-leases"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("leases")
      .select(
        "*, properties(property_name, address, property_type, landlords(first_name, last_name, phone_number))",
      )
      .order("end_date", { ascending: false });
    if (error) throw new Error(error.message);
    return data;
  },
});
