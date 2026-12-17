/* supabase.js — one place that talks to Supabase: the client, auth helpers
   and small data helpers used by every tab. */

const SB = (() => {
  let client = null;

  function init() {
    if (!SUPABASE_URL || SUPABASE_URL === "PASTE_PROJECT_URL_HERE" ||
        !SUPABASE_ANON_KEY || SUPABASE_ANON_KEY === "PASTE_PUBLISHABLE_KEY_HERE") {
      return null;
    }
    client = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    return client;
  }

  function configured() { return client !== null; }
  function c() { return client; }

  async function getSession() {
    const { data } = await client.auth.getSession();
    return data.session || null;
  }

  function onAuthChange(cb) { client.auth.onAuthStateChange((_e, s) => cb(s)); }

  async function signIn(email, password) {
    const { error } = await client.auth.signInWithPassword({ email, password });
    return error;
  }

  async function signOut() { await client.auth.signOut(); }

  /* ---- generic data helpers (all require a signed-in session via RLS) ---- */
  async function select(table, filters = {}, order = null, columns = "*") {
    let q = client.from(table).select(columns);
    for (const [col, val] of Object.entries(filters)) q = q.eq(col, val);
    if (order) q = q.order(order.col, { ascending: order.asc !== false });
    const { data, error } = await q;
    if (error) throw error;
    return data || [];
  }

  async function selectInRange(table, col, from, to, columns = "*") {
    const { data, error } = await client.from(table)
      .select(columns).gte(col, from).lte(col, to);
    if (error) throw error;
    return data || [];
  }

  async function insert(table, row) {
    const { data, error } = await client.from(table).insert(row).select().single();
    if (error) throw error;
    return data;
  }

  async function update(table, id, values) {
    const { error } = await client.from(table).update(values).eq("id", id);
    if (error) throw error;
  }

  async function upsert(table, rows, conflictCols) {
    const { error } = await client.from(table).upsert(rows, { onConflict: conflictCols });
    if (error) throw error;
  }

  return { init, configured, c, getSession, onAuthChange, signIn, signOut,
           select, selectInRange, insert, update, upsert };
})();