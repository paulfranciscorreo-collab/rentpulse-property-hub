<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Portal role is derived from which table holds the signed-in user's row (`landlords` or `tenants`); the schema is fixed at five tables, so there is no roles table. Why: the owner asked for exactly these tables.
- App data is read and written from the browser Supabase client under RLS, with query options in `src/lib/queries.ts`; all data keys start with `["data", …]` so one invalidation refreshes every list. Why: protected pages render client-side only.
- Lease vacancy rules and signup record creation live in database triggers; `src/lib/rent-rules.ts` mirrors them for the UI and holds dashboard maths, tested in `src/test/rent-rules.test.ts`. Why: rules must hold whatever client writes.
- Money is formatted only through `peso()` and dates through `formatDay()` in `src/lib/format.ts`. Why: consistent ₱ and en-PH output.
- Status colours come from `StatusBadge`; colours are tokens in `src/styles.css`. Why: one source for badge meaning.
- Tenants may only insert payments as `Pending` on their own Active lease (RLS); the row is built by `tenantPaymentRow()` and only landlords change a payment's status. Why: landlords verify tenant-submitted payments.
- Both portals render through `PortalShell` (`src/components/portal-shell.tsx`); layout routes only supply nav items and the user. Why: the owner wants identical navigation and Sign out placement for every role.
- Sign-up password checks come only from `src/lib/password-rules.ts` (length minimum, no complexity). Why: the owner wants simple demo passwords.
- "Add Tenant → registered tenant" inserts nothing; it hands off to `/landlord/leases?tenant=<id>`. Why: the fixed schema links a landlord to a tenant only through a lease.
