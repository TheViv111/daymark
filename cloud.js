// Supabase anon keys are client-facing; all workspace reads/writes require the
// separate sync password checked inside the security-definer RPCs.
(() => {
  const PROJECT_URL = 'https://ichbemtrrlotpaykcuhl.supabase.co';
  const ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImljaGJlbXRycmxvdHBheWtjdWhsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcwNTYyMjksImV4cCI6MjExMjYzMjIyOX0.5Ay4arkvQ5TyRwabI7vpHHv5PE5mpVJtC7oHXLYNLT4';
  const STORAGE_KEY = 'daymark-sync-password';
  const secret = () => localStorage.getItem(STORAGE_KEY) || '';
  async function rpc(name, args) {
    const response = await fetch(`${PROJECT_URL}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args)
    });
    const body = await response.json().catch(() => null);
    if (!response.ok) throw new Error(body?.message || body?.details || body?.hint || 'Sync request failed. Check your sync password and Supabase setup.');
    return body;
  }
  window.DaymarkCloud = {
    configured: true,
    hasPassword: () => Boolean(secret()),
    savePassword: value => { if (value) localStorage.setItem(STORAGE_KEY, value); else localStorage.removeItem(STORAGE_KEY); },
    clearPassword: () => localStorage.removeItem(STORAGE_KEY),
    read: () => rpc('daymark_read_workspace', { p_password: secret() }),
    write: workspace => rpc('daymark_write_workspace', { p_password: secret(), p_workspace: workspace })
  };
})();
