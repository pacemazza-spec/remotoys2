# V12.0 / V12.1 — Mercado Libre historical import candidate

Owner + AAL2 only. OAuth authorization-code + PKCE S256, single-use state (10 minutes), server-side encrypted tokens, serialized refresh/import via a database lease. No write endpoint to Mercado Libre. No inventory or existing order mutation. Imported records isolated from existing financial calculations; reported sale_fee is not reconciled billing.

## Activation (not deployed by this PR)
1. Create a Chilean Mercado Libre application with read permissions, offline access and PKCE enabled.
2. Register exactly the Supabase function URL as redirect URI:
   https://coydlvqpjqoefzktuskj.supabase.co/functions/v1/mercadolibre-history
3. In Supabase Edge Function secrets configure ML_CLIENT_ID, ML_CLIENT_SECRET, and ML_TOKEN_ENCRYPTION_KEY (32 random bytes, standard base64). Never commit or paste credentials. Keep the encryption key backed up securely; rotating it needs a migration or reconnect.
4. Review/apply supabase/pending/v12_mercadolibre_history.sql as a new tracked migration after isolated SQL tests. Deploy mercadolibre-history with gateway JWT verification disabled for the OAuth GET callback; the POST handler independently validates the Supabase JWT with Auth, AAL2 and owner membership. Only production origin is allowed. Verify anonymous/ordinary/admin rejection.
5. After regression CI passes and production release is approved, log in at /admin with owner MFA, choose Mercado Libre, connect, then log in again after OAuth redirect and import. Keep the module open; pause/resume from saved cursor. No background sync yet.

## Limits and validation
- Order search exposes up to 12 months and can omit cancellations; historical reconciliation requires future billing/returns APIs.
- Seven-day overlapping windows, 50 results per request, upserts by owner/seller/order. The safety cap stops a dense window at 1000 instead of falsely claiming completeness. Retry after interruptions; overlapping counts are processed records, not unique sales.
- Date filtering is hour precision; seller results can change during import. Exact boundary and pagination behavior must be checked on real seller account. No buyer names, addresses, emails, or full raw payload retained.
- No live login, real API call, migration, or production deployment has been performed by this candidate. Test refresh failure and lease expiry, callback replay, wrong seller, canceled order coverage, and high-volume periods before enabling. No automatic inventory deduction. 
- Sources: https://developers.mercadolibre.cl/autenticacion-y-autorizacion and https://developers.mercadolibre.cl/es_ar/gestiona-ventas
