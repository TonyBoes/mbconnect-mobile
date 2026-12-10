// Minimal stand-in for @firebase/rules-unit-testing (not installed here), built on the firebase
// compat SDK. Same calls the mbc-app suite uses; emulator REST endpoints as the real package.
import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';
let n = 0;
export async function initializeTestEnvironment({ projectId, firestore: { host, port, rules } }) {
  const base = `http://${host}:${port}`;
  const r = await fetch(`${base}/emulator/v1/projects/${projectId}:securityRules`, {
    method: 'PUT', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ rules: { files: [{ name: 'firestore.rules', content: rules }] } }),
  });
  if (!r.ok) throw new Error(`rules load failed ${r.status}: ${await r.text()}`);
  const apps = [];
  const make = (token) => {
    const app = firebase.initializeApp({ projectId }, `ctx-${n++}`);
    apps.push(app);
    const db = app.firestore();
    db.useEmulator(host, port, token === undefined ? undefined : { mockUserToken: token });
    return { firestore: () => db };
  };
  return {
    unauthenticatedContext: () => make(undefined),
    authenticatedContext: (uid, claims = {}) => make({ sub: uid, user_id: uid, ...claims }),
    withSecurityRulesDisabled: async (fn) => { const c = make('owner'); try { await fn(c); } finally {} },
    clearFirestore: async () => {
      const d = await fetch(`${base}/emulator/v1/projects/${projectId}/databases/(default)/documents`, { method: 'DELETE' });
      if (!d.ok) throw new Error(`clear failed ${d.status}`);
    },
    cleanup: async () => { await Promise.all(apps.map((a) => a.delete())); },
  };
}
export async function assertSucceeds(p) { return await p; }
export async function assertFails(p) {
  try { await p; } catch (e) {
    const c = String(e?.code ?? '').toLowerCase();
    if (c.includes('permission') || /permission|insufficient|PERMISSION_DENIED/i.test(String(e?.message))) return e;
    throw new Error(`Expected permission denied, got: ${e?.code} ${e?.message}`);
  }
  throw new Error('Expected request to fail, but it succeeded.');
}
