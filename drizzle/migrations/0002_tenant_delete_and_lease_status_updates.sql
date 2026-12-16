GRANT DELETE ON public.tenants TO authenticated;

CREATE POLICY "Landlords delete unregistered tenants without leases" ON public.tenants
  FOR DELETE TO authenticated
  USING (
    (SELECT public.current_landlord_id()) IS NOT NULL
    AND user_id IS NULL
    AND NOT EXISTS (
      SELECT 1 FROM public.leases AS lease
      WHERE lease.tenant_id = tenants.tenant_id
    )
  );

CREATE OR REPLACE FUNCTION public.enforce_lease_vacancy() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  current_status text;
BEGIN
  IF TG_OP = 'INSERT' OR NEW.property_id IS DISTINCT FROM OLD.property_id THEN
    SELECT status INTO current_status
      FROM public.properties
      WHERE property_id = NEW.property_id
      FOR UPDATE;
    IF current_status IS DISTINCT FROM 'Vacant' THEN
      RAISE EXCEPTION 'Only vacant properties can be leased';
    END IF;
  ELSIF NEW.lease_status = 'Active' AND OLD.lease_status IS DISTINCT FROM 'Active' THEN
    SELECT status INTO current_status
      FROM public.properties
      WHERE property_id = NEW.property_id
      FOR UPDATE;
    IF current_status IS DISTINCT FROM 'Vacant' THEN
      RAISE EXCEPTION 'Only vacant properties can have an active lease';
    END IF;
  END IF;

  IF NEW.lease_status = 'Active' THEN
    UPDATE public.properties
      SET status = 'Occupied'
      WHERE property_id = NEW.property_id;
  END IF;

  IF TG_OP = 'UPDATE'
    AND OLD.lease_status = 'Active'
    AND (NEW.lease_status IS DISTINCT FROM 'Active' OR NEW.property_id IS DISTINCT FROM OLD.property_id)
    AND NOT EXISTS (
      SELECT 1 FROM public.leases AS other_lease
      WHERE other_lease.property_id = OLD.property_id
        AND other_lease.lease_status = 'Active'
        AND other_lease.lease_id <> OLD.lease_id
    ) THEN
    UPDATE public.properties
      SET status = 'Vacant'
      WHERE property_id = OLD.property_id
        AND status = 'Occupied';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.enforce_lease_vacancy() FROM public, anon, authenticated;
DROP TRIGGER IF EXISTS leases_enforce_vacancy ON public.leases;
CREATE TRIGGER leases_enforce_vacancy
  BEFORE INSERT OR UPDATE OF property_id, lease_status ON public.leases
  FOR EACH ROW EXECUTE FUNCTION public.enforce_lease_vacancy();