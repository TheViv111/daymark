// Supabase anon keys are client-facing; all workspace reads/writes require the
// separate sync password checked inside the security-definer RPCs.
(() => {
  const PROJECT_URL = 'https://ichbemtrrlotpaykcuhl.supabase.co';
  const ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImljaGJlbXRycmxvdHBheWtjdWhsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcwNTYyMjksImV4cCI6MjExMjYzMjIyOX0.5Ay4arkvQ5TyRwabI7vpHHv5PE5mpVJtC7oHXLYNLT4';
  const STORAGE_KEY = 'daymark-sync-password';
  const MAX_PAYLOAD_BYTES = 5 * 1024 * 1024;
  const secret = () => localStorage.getItem(STORAGE_KEY) || '';

  async function rpc(name, args) {
    const response = await fetch(`${PROJECT_URL}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args)
    });
    const body = await response.json().catch(() => null);
    if (!response.ok) {
      const msg = body?.message || body?.details || body?.hint || 'Sync request failed. Check your sync password and Supabase setup.';
      const err = new Error(msg);
      err.code = body?.code;
      err.status = response.status;
      err.isConflict = response.status === 409 || body?.code === '40001' || /SYNC_CONFLICT/i.test(msg);
      err.isMissingRpc = response.status === 404 || /Could not find the function/i.test(msg);
      throw err;
    }
    return body;
  }

  function validateWorkspace(workspace) {
    if (!workspace || typeof workspace !== 'object' || Array.isArray(workspace)) {
      throw new Error('Invalid workspace payload.');
    }
    if (!Array.isArray(workspace.tasks) || !Array.isArray(workspace.lists)) {
      throw new Error('Workspace must contain tasks and lists arrays.');
    }
    const bytes = new Blob([JSON.stringify(workspace)]).size;
    if (bytes > MAX_PAYLOAD_BYTES) {
      throw new Error(`Workspace exceeds 5 MB sync limit (${(bytes / (1024 * 1024)).toFixed(1)} MB).`);
    }
  }

  window.DaymarkCloud = {
    configured: true,
    hasPassword: () => Boolean(secret()),
    savePassword: (value) => { if (value) localStorage.setItem(STORAGE_KEY, value); else localStorage.removeItem(STORAGE_KEY); },
    clearPassword: () => localStorage.removeItem(STORAGE_KEY),
    read: () => rpc('daymark_read_workspace', { p_password: secret() }),
    write: (workspace) => {
      validateWorkspace(workspace);
      return rpc('daymark_write_workspace', { p_password: secret(), p_workspace: workspace });
    },
    async readV2() {
      try {
        const res = await rpc('daymark_read_workspace_v2', { p_password: secret() });
        return { workspace: res?.workspace || {}, revision: res?.revision ?? null, updatedAt: res?.updated_at || null };
      } catch (e) {
        if (!e.isMissingRpc) throw e;
        const legacy = await rpc('daymark_read_workspace', { p_password: secret() });
        return { workspace: legacy || {}, revision: null, updatedAt: legacy?.updatedAt || null };
      }
    },
    async writeV2(workspace, expectedRevision = null) {
      validateWorkspace(workspace);
      try {
        const res = await rpc('daymark_write_workspace_v2', {
          p_password: secret(),
          p_workspace: workspace,
          p_expected_revision: expectedRevision
        });
        return { revision: res?.revision ?? null, updatedAt: res?.updated_at || null };
      } catch (e) {
        if (!e.isMissingRpc) throw e;
        const changedAt = await rpc('daymark_write_workspace', { p_password: secret(), p_workspace: workspace });
        return { revision: null, updatedAt: changedAt || new Date().toISOString() };
      }
    }
  };
})();
