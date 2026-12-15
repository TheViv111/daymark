# Private personal sync setup

Daymark stores its working data locally and uses Supabase only when a sync password has been saved in Settings. The app's public anon key is not sufficient to read or change the workspace: both RPC functions check a bcrypt password hash, and the backing table is not directly available to API roles.

## One-time project setup

1. In the linked Supabase project, open **SQL Editor** and run `supabase/migrations/202612120001_daymark_workspaces.sql`, followed by `supabase/migrations/202612150001_harden_sync_gate.sql`.
2. Create a long random password for your own devices. Use at least 32 random characters and keep it private.
3. In SQL Editor, run this statement after replacing the quoted placeholder with that password:

```sql
insert into public.daymark_sync_gate(singleton, password_hash)
values (true, extensions.crypt('REPLACE_WITH_YOUR_LONG_RANDOM_SYNC_PASSWORD', extensions.gen_salt('bf', 12)));
```

4. Enter the same password in Daymark **Settings → Private sync** on each device, then press **Connect and sync**.

Do not put the password in the repository or share it in chat. To rotate it, update the `password_hash` row using the same SQL expression, then replace the saved password on each device. If a device is lost, rotate the password before using sync again.

The existing project URL and anon key are client values, not database credentials. The sync password protects the workspace RPCs; network transport uses HTTPS. Local tasks remain available if the network is unavailable. Simultaneous edits use a last-write-wins workspace snapshot, so avoid editing on multiple devices while both are offline and then reconnecting.
