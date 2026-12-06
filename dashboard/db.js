/* GMAO leon: shared database on Supabase.
 * Anyone can read; only users listed in public.admins can write (enforced by RLS on the server).
 * The app keeps working on its in-memory object; save() diffs it against what was last
 * synced and only sends the records that changed. */
(function () {
  'use strict';
  // Project URL and publishable key are public by design: access is controlled by RLS.
  const URL = 'https://qnobgtwtqgpnxqzhrroj.supabase.co';
  const KEY = 'sb_publishable_9-HDOVYUXkPIxHj6lpAKqg_27SxfeTV';
  const TABLES = ['equipements', 'pannes', 'interventions', 'preventif', 'ot', 'clients', 'services', 'equipe', 'pieces'];
  const PAGE = 1000;
  const CHUNK = 500;

  const sb = window.supabase.createClient(URL, KEY);
  let synced = new Map(); // "tbl/uid" -> JSON string last confirmed on the server
  let syncedState = '';
  let queue = Promise.resolve();

  const key = (t, uid) => `${t}/${uid}`;
  const stateOf = (data, extra) => ({ params: data.params, meta: data.meta, report: extra.report || null, source: extra.source || '', isDemo: !!extra.isDemo });

  async function fetchAll() {
    const rows = [];
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await sb.from('records').select('tbl, uid, data').order('tbl').order('uid').range(from, from + PAGE - 1);
      if (error) throw error;
      rows.push(...data);
      if (data.length < PAGE) return rows;
    }
  }

  // Returns { data, report, source, isDemo, saved } or null when the database is empty.
  async function load() {
    const [{ data: st, error }, rows] = await Promise.all([sb.from('app_state').select('data, updated_at').eq('id', 1).maybeSingle(), fetchAll()]);
    if (error) throw error;
    if (!st) { synced = new Map(); syncedState = ''; return null; }
    const data = Object.fromEntries(TABLES.map((t) => [t, []]));
    data.params = st.data.params;
    data.meta = st.data.meta;
    synced = new Map();
    for (const r of rows) {
      if (!data[r.tbl]) continue;
      data[r.tbl].push(r.data);
      synced.set(key(r.tbl, r.uid), JSON.stringify(r.data));
    }
    syncedState = JSON.stringify(st.data);
    return { data, report: st.data.report, source: st.data.source, isDemo: st.data.isDemo, saved: Date.parse(st.updated_at) };
  }

  async function push(data, extra) {
    const now = new Map();
    const upserts = [];
    for (const t of TABLES) for (const r of data[t]) {
      const k = key(t, r.uid);
      const json = JSON.stringify(r);
      now.set(k, json);
      if (synced.get(k) !== json) upserts.push({ tbl: t, uid: r.uid, data: r, updated_at: new Date().toISOString() });
    }
    const removed = [...synced.keys()].filter((k) => !now.has(k));
    const state = stateOf(data, extra);
    const stateJson = JSON.stringify(state);

    for (let i = 0; i < upserts.length; i += CHUNK) {
      const { error } = await sb.from('records').upsert(upserts.slice(i, i + CHUNK));
      if (error) throw error;
      upserts.slice(i, i + CHUNK).forEach((u) => synced.set(key(u.tbl, u.uid), now.get(key(u.tbl, u.uid))));
    }
    const byTable = {};
    removed.forEach((k) => { const [t, ...u] = k.split('/'); (byTable[t] = byTable[t] || []).push(u.join('/')); });
    for (const [t, uids] of Object.entries(byTable)) {
      for (let i = 0; i < uids.length; i += CHUNK) {
        const part = uids.slice(i, i + CHUNK);
        const { error } = await sb.from('records').delete().eq('tbl', t).in('uid', part);
        if (error) throw error;
        part.forEach((u) => synced.delete(key(t, u)));
      }
    }
    if (stateJson !== syncedState) {
      const { error } = await sb.from('app_state').upsert({ id: 1, data: state, updated_at: new Date().toISOString() });
      if (error) throw error;
      syncedState = stateJson;
    }
  }

  // Saves run one after another so two quick edits never race.
  function save(data, extra) {
    const snapshot = JSON.parse(JSON.stringify(data));
    const run = queue.then(() => push(snapshot, extra || {}));
    queue = run.catch(() => {});
    return run;
  }

  // ---------- admin session ----------
  async function isAdmin() {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return false;
    const { data, error } = await sb.from('admins').select('user_id').eq('user_id', session.user.id).maybeSingle();
    return !error && !!data;
  }
  async function signIn(email, password) {
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message === 'Invalid login credentials' ? 'E-mail ou mot de passe incorrect.' : error.message);
    if (!(await isAdmin())) {
      await sb.auth.signOut();
      throw new Error('Ce compte n’a pas les droits administrateur.');
    }
  }
  async function signOut() { await sb.auth.signOut(); }
  async function userEmail() { const { data: { session } } = await sb.auth.getSession(); return session ? session.user.email : ''; }
  const onAuthChange = (fn) => sb.auth.onAuthStateChange((event) => setTimeout(() => fn(event), 0));

  window.GMDb = { load, save, isAdmin, signIn, signOut, userEmail, onAuthChange };
})();
