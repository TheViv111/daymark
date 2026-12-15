import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function createHarness() {
  const store = new Map();
  const bridgeWrites = [];
  const rpcCalls = [];
  const context = {
    console,
    Date,
    Math,
    JSON,
    Set,
    Map,
    Array,
    Object,
    Number,
    String,
    Boolean,
    Error,
    Blob: class { constructor(parts) { this.size = Buffer.byteLength(parts.join('')); } },
    URLSearchParams,
    location: { search: '', href: 'http://localhost/' },
    crypto: { randomUUID: () => 'test-uuid' },
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k)
    },
    navigator: { onLine: true },
    document: {
      body: { dataset: {}, classList: { contains: () => false, remove: () => {}, toggle: () => {} } },
      querySelector: (sel) => sel === '#search-input' ? null : ({ innerHTML: '', classList: { add: () => {}, remove: () => {} }, querySelector: () => null, open: false, showModal: () => {}, close: () => {}, focus: () => {} }),
      querySelectorAll: () => [],
      addEventListener: () => {}
    },
    window: {
      addEventListener: () => {},
      DaymarkBridge: {
        saveWorkspace: (data) => bridgeWrites.push(JSON.parse(data)),
        loadWorkspace: () => null,
        setAppearance: () => {}
      }
    },
    fetch: async (url, init) => {
      const name = url.split('/rpc/')[1];
      const body = JSON.parse(init.body);
      rpcCalls.push({ name, body });
      if (name === 'daymark_read_workspace_v2') {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            workspace: { tasks: [{ id: 'r1', title: 'Remote task', tag: 'work' }], lists: [{ name: 'Personal', color: '#878fc7' }] },
            revision: 5,
            updated_at: '2026-12-15T10:00:00Z'
          })
        };
      }
      if (name === 'daymark_write_workspace_v2') {
        return { ok: true, status: 200, json: async () => ({ revision: 6, updated_at: '2026-12-15T10:01:00Z' }) };
      }
      return { ok: false, status: 404, json: async () => ({ message: 'not found' }) };
    },
    setTimeout,
    clearTimeout,
    setInterval: () => 0,
    clearInterval
  };
  context.window.fetch = context.fetch;
  context.window.localStorage = context.localStorage;
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(new URL('../cloud.js', import.meta.url), 'utf8'), context);
  context.DaymarkCloud = context.window.DaymarkCloud;
  vm.runInContext(fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8'), context);
  return { context, store, bridgeWrites, rpcCalls };
}

test('migrate upgrades legacy v1 task tag to tags array and stamps schemaVersion 2', () => {
  const { context } = createHarness();
  const migrated = context.migrate({
    tasks: [{ id: '1', title: 'Legacy', tag: 'study' }],
    lists: [{ name: 'Personal' }],
    customField: 'keep-me'
  });
  assert.equal(migrated.schemaVersion, 2);
  assert.deepEqual(Array.from(migrated.tasks[0].tags), ['study']);
  assert.equal(migrated.customField, 'keep-me');
});

test('cloudStartup reads v2 revision and writes migrated state to native bridge', async () => {
  const { context, store, bridgeWrites } = createHarness();
  context.window.DaymarkCloud.savePassword('a-very-long-private-sync-password');
  await context.cloudStartup(false);
  assert.equal(store.get('daymark-sync-revision'), '5');
  assert.equal(store.get('daymark-sync-status'), 'synced');
  assert.ok(bridgeWrites.length >= 1);
  assert.equal(bridgeWrites.at(-1).tasks[0].title, 'Remote task');
});

test('applyCloudResult flags conflict when both local dirty and remote revision changed', async () => {
  const { context, store } = createHarness();
  store.set('daymark-cloud-dirty', '1');
  store.set('daymark-sync-revision', '4');
  await context.applyCloudResult({
    workspace: { tasks: [{ id: 'r1', title: 'Remote' }], lists: [{ name: 'Personal' }] },
    revision: 5,
    updatedAt: '2026-12-15T10:00:00Z'
  }, false);
  assert.equal(store.get('daymark-sync-status'), 'conflict');
});

test('DaymarkCloud.writeV2 rejects invalid workspace shape', async () => {
  const { context } = createHarness();
  await assert.rejects(() => context.window.DaymarkCloud.writeV2({ tasks: 'bad', lists: [] }, 1), /Workspace must contain tasks and lists arrays/);
});
