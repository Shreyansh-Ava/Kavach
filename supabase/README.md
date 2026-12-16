# Reports backend

`reports` is private. `public_feed` is a masked copy that the dashboard reads. Only the `submit-report` function can write.

## Set up (about 10 minutes)

1. In the Supabase SQL editor, run `migrations/20261216120000_reports.sql`, then `seed.sql`.
2. Deploy the function. Supabase provides its keys, so there is nothing to paste.

   ```
   npx supabase login
   npx supabase functions deploy submit-report --project-ref YOUR_REF --no-verify-jwt
   ```

   `--no-verify-jwt` is needed because the new publishable keys are not JWTs. The function checks every report itself.
3. Copy `.env.example` to `.env`. Fill in the project URL and the **publishable** key (or the older `anon` key). Add the same two values in Vercel, then redeploy.

Never put a `sb_secret_` or `service_role` key in `.env`, in Vercel or in git.

## Attack it before the demo

```
export URL=https://YOUR_REF.supabase.co
export KEY=your-publishable-key
```

| Try to | Command | Should give |
|---|---|---|
| Read private reports | `curl "$URL/rest/v1/reports?select=*" -H "apikey: $KEY"` | 401 or 403, permission denied |
| Add a report directly | `curl -X POST "$URL/rest/v1/reports" -H "apikey: $KEY" -H "Content-Type: application/json" -d '{"target_type":"none","scam_type":"other","score":1,"device_id":"00000000-0000-4000-8000-000000000000","ip_hash":"x"}'` | 401 or 403, permission denied |
| Change reports | `curl -X PATCH "$URL/rest/v1/reports?score=gte.0" -H "apikey: $KEY" -H "Content-Type: application/json" -d '{"status":"approved"}'` | 401 or 403, permission denied |
| Delete reports | `curl -X DELETE "$URL/rest/v1/reports?score=gte.0" -H "apikey: $KEY"` | 401 or 403, permission denied |
| Fake a public row | `curl -X POST "$URL/rest/v1/public_feed" -H "apikey: $KEY" -H "Content-Type: application/json" -d '{"scam_type":"other"}'` | 401 or 403, permission denied |
| Read the masked feed | `curl "$URL/rest/v1/public_feed?select=*&limit=2" -H "apikey: $KEY"` | 200, with masked IDs |
| Send message text | `curl -X POST "$URL/functions/v1/submit-report" -H "apikey: $KEY" -H "Content-Type: application/json" -d '{"targetType":"none","scamType":"other","score":50,"deviceId":"00000000-0000-4000-8000-000000000000","text":"hello"}'` | 400, refused |
| Flood from one device | Run the last command 6 times without `,"text":"hello"` | 200 five times, then 429 |

## Known limit

Someone can change their device ID and spoof their IP address. That is why a report never counts as proof until a person approves it.
