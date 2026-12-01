CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
    -- Link to the tenant record a landlord already added for this email, if any.
    UPDATE public.tenants SET user_id = NEW.id
    WHERE tenant_id = (
      SELECT t.tenant_id FROM public.tenants t
      WHERE lower(t.email) = lower(NEW.email) AND t.user_id IS NULL
      ORDER BY t.created_at LIMIT 1
    );
    IF NOT FOUND THEN
      INSERT INTO public.tenants (user_id, first_name, last_name, email, phone_number)
      VALUES (NEW.id, v_first, v_last, NEW.email, v_phone);
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.tenant_landlord_ids()
 RETURNS SETOF uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT p.landlord_id FROM public.properties p
  JOIN public.leases le ON le.property_id = p.property_id
  JOIN public.tenants t ON t.tenant_id = le.tenant_id
  WHERE t.user_id = auth.uid()
$function$;
REVOKE EXECUTE ON FUNCTION public.tenant_landlord_ids() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.tenant_landlord_ids() TO authenticated, service_role;

ALTER POLICY "Landlords read own record" ON public.landlords
  USING (user_id = (select auth.uid()) OR landlord_id IN (select public.tenant_landlord_ids()));
ALTER POLICY "Landlords read own record" ON public.landlords
  RENAME TO "Landlords read own record, tenants read their landlord";

ALTER POLICY "Landlords record payments on own leases" ON public.payments
  WITH CHECK (
    lease_id IN (select public.landlord_lease_ids())
    OR (
      payment_status = 'Pending'
      AND lease_id IN (
        SELECT le.lease_id FROM public.leases le
        WHERE le.tenant_id = (select public.current_tenant_id()) AND le.lease_status = 'Active'
      )
    )
  );
ALTER POLICY "Landlords record payments on own leases" ON public.payments
  RENAME TO "Landlords record payments, tenants submit pending payments";