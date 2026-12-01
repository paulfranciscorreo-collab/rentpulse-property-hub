CREATE TABLE public.landlords (
  landlord_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  first_name text NOT NULL,
  last_name text NOT NULL,
  email text NOT NULL UNIQUE,
  phone_number text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.properties (
  property_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  landlord_id uuid NOT NULL REFERENCES public.landlords(landlord_id) ON DELETE CASCADE,
  property_name text NOT NULL,
  address text NOT NULL,
  property_type text NOT NULL CHECK (property_type IN ('Apartment','Condo','House','Commercial')),
  monthly_rent numeric(12,2) NOT NULL CHECK (monthly_rent >= 0),
  status text NOT NULL DEFAULT 'Vacant' CHECK (status IN ('Vacant','Occupied','Maintenance')),
  image_url text
);
CREATE INDEX properties_landlord_id_idx ON public.properties (landlord_id);

CREATE TABLE public.tenants (
  tenant_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE,
  first_name text NOT NULL,
  last_name text NOT NULL,
  email text NOT NULL UNIQUE,
  phone_number text NOT NULL DEFAULT '',
  emergency_contact text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.leases (
  lease_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.properties(property_id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL REFERENCES public.tenants(tenant_id) ON DELETE RESTRICT,
  start_date date NOT NULL,
  end_date date NOT NULL,
  rent_amount numeric(12,2) NOT NULL CHECK (rent_amount >= 0),
  security_deposit numeric(12,2) NOT NULL DEFAULT 0 CHECK (security_deposit >= 0),
  lease_status text NOT NULL DEFAULT 'Active' CHECK (lease_status IN ('Active','Pending','Expired','Terminated')),
  CHECK (end_date > start_date)
);
CREATE INDEX leases_property_id_idx ON public.leases (property_id);
CREATE INDEX leases_tenant_id_idx ON public.leases (tenant_id);

CREATE TABLE public.payments (
  payment_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lease_id uuid NOT NULL REFERENCES public.leases(lease_id) ON DELETE CASCADE,
  payment_date date NOT NULL,
  amount_paid numeric(12,2) NOT NULL CHECK (amount_paid >= 0),
  payment_method text NOT NULL CHECK (payment_method IN ('GCash','Maya','Bank Transfer','Cash')),
  payment_status text NOT NULL DEFAULT 'Paid' CHECK (payment_status IN ('Paid','Pending','Overdue')),
  reference_number text NOT NULL DEFAULT ''
);
CREATE INDEX payments_lease_id_idx ON public.payments (lease_id);
CREATE INDEX payments_date_idx ON public.payments (payment_date DESC);

GRANT SELECT, UPDATE ON public.landlords TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.properties TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.tenants TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.leases TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payments TO authenticated;
GRANT ALL ON public.landlords, public.properties, public.tenants, public.leases, public.payments TO service_role;

ALTER TABLE public.landlords ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

-- Helper functions (security definer so policies do not recurse across tables)
CREATE FUNCTION public.current_landlord_id() RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT landlord_id FROM public.landlords WHERE user_id = auth.uid()
$$;
CREATE FUNCTION public.current_tenant_id() RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT tenant_id FROM public.tenants WHERE user_id = auth.uid()
$$;
CREATE FUNCTION public.landlord_property_ids() RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.property_id FROM public.properties p
  JOIN public.landlords l ON l.landlord_id = p.landlord_id
  WHERE l.user_id = auth.uid()
$$;
CREATE FUNCTION public.landlord_lease_ids() RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT le.lease_id FROM public.leases le
  JOIN public.properties p ON p.property_id = le.property_id
  JOIN public.landlords l ON l.landlord_id = p.landlord_id
  WHERE l.user_id = auth.uid()
$$;
CREATE FUNCTION public.tenant_lease_ids() RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT le.lease_id FROM public.leases le
  JOIN public.tenants t ON t.tenant_id = le.tenant_id
  WHERE t.user_id = auth.uid()
$$;
CREATE FUNCTION public.tenant_property_ids() RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT le.property_id FROM public.leases le
  JOIN public.tenants t ON t.tenant_id = le.tenant_id
  WHERE t.user_id = auth.uid()
$$;

REVOKE EXECUTE ON FUNCTION public.current_landlord_id(), public.current_tenant_id(), public.landlord_property_ids(), public.landlord_lease_ids(), public.tenant_lease_ids(), public.tenant_property_ids() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.current_landlord_id(), public.current_tenant_id(), public.landlord_property_ids(), public.landlord_lease_ids(), public.tenant_lease_ids(), public.tenant_property_ids() TO authenticated, service_role;

-- landlords
CREATE POLICY "Landlords read own record" ON public.landlords FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));
CREATE POLICY "Landlords update own record" ON public.landlords FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

-- properties
CREATE POLICY "Landlords and renting tenants read properties" ON public.properties FOR SELECT TO authenticated
  USING (landlord_id = (select public.current_landlord_id()) OR property_id IN (select public.tenant_property_ids()));
CREATE POLICY "Landlords add own properties" ON public.properties FOR INSERT TO authenticated
  WITH CHECK (landlord_id = (select public.current_landlord_id()));
CREATE POLICY "Landlords update own properties" ON public.properties FOR UPDATE TO authenticated
  USING (landlord_id = (select public.current_landlord_id())) WITH CHECK (landlord_id = (select public.current_landlord_id()));
CREATE POLICY "Landlords delete own properties" ON public.properties FOR DELETE TO authenticated
  USING (landlord_id = (select public.current_landlord_id()));

-- tenants
CREATE POLICY "Tenants read own record, landlords read directory" ON public.tenants FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.current_landlord_id()) IS NOT NULL);
CREATE POLICY "Landlords add tenants" ON public.tenants FOR INSERT TO authenticated
  WITH CHECK ((select public.current_landlord_id()) IS NOT NULL AND user_id IS NULL);
CREATE POLICY "Tenants update own record" ON public.tenants FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

-- leases
CREATE POLICY "Landlords and tenants read their leases" ON public.leases FOR SELECT TO authenticated
  USING (property_id IN (select public.landlord_property_ids()) OR tenant_id = (select public.current_tenant_id()));
CREATE POLICY "Landlords create leases on own properties" ON public.leases FOR INSERT TO authenticated
  WITH CHECK (property_id IN (select public.landlord_property_ids()));
CREATE POLICY "Landlords update leases on own properties" ON public.leases FOR UPDATE TO authenticated
  USING (property_id IN (select public.landlord_property_ids())) WITH CHECK (property_id IN (select public.landlord_property_ids()));
CREATE POLICY "Landlords delete leases on own properties" ON public.leases FOR DELETE TO authenticated
  USING (property_id IN (select public.landlord_property_ids()));

-- payments
CREATE POLICY "Landlords and tenants read their payments" ON public.payments FOR SELECT TO authenticated
  USING (lease_id IN (select public.landlord_lease_ids()) OR lease_id IN (select public.tenant_lease_ids()));
CREATE POLICY "Landlords record payments on own leases" ON public.payments FOR INSERT TO authenticated
  WITH CHECK (lease_id IN (select public.landlord_lease_ids()));
CREATE POLICY "Landlords update payments on own leases" ON public.payments FOR UPDATE TO authenticated
  USING (lease_id IN (select public.landlord_lease_ids())) WITH CHECK (lease_id IN (select public.landlord_lease_ids()));
CREATE POLICY "Landlords delete payments on own leases" ON public.payments FOR DELETE TO authenticated
  USING (lease_id IN (select public.landlord_lease_ids()));

-- Lease rule: new leases only on Vacant properties; an Active lease marks the property Occupied
CREATE FUNCTION public.enforce_lease_vacancy() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  current_status text;
BEGIN
  SELECT status INTO current_status FROM public.properties WHERE property_id = NEW.property_id FOR UPDATE;
  IF current_status IS DISTINCT FROM 'Vacant' THEN
    RAISE EXCEPTION 'Only vacant properties can be leased';
  END IF;
  IF NEW.lease_status = 'Active' THEN
    UPDATE public.properties SET status = 'Occupied' WHERE property_id = NEW.property_id;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.enforce_lease_vacancy() FROM public, anon, authenticated;
CREATE TRIGGER leases_enforce_vacancy BEFORE INSERT ON public.leases
  FOR EACH ROW EXECUTE FUNCTION public.enforce_lease_vacancy();

-- Sign-up: create the landlord or tenant record from the registration details
CREATE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  meta jsonb := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);
  v_first text := COALESCE(NULLIF(meta->>'first_name', ''), 'New');
  v_last text := COALESCE(NULLIF(meta->>'last_name', ''), 'User');
  v_phone text := COALESCE(meta->>'phone_number', '');
BEGIN
  IF meta->>'role' = 'landlord' THEN
    INSERT INTO public.landlords (user_id, first_name, last_name, email, phone_number)
    VALUES (NEW.id, v_first, v_last, NEW.email, v_phone);
  ELSE
    INSERT INTO public.tenants (user_id, first_name, last_name, email, phone_number)
    VALUES (NEW.id, v_first, v_last, NEW.email, v_phone)
    ON CONFLICT (email) DO UPDATE SET user_id = EXCLUDED.user_id
    WHERE public.tenants.user_id IS NULL;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();