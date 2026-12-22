// Client Supabase de test, injecté dans la page avant l'app (window.__teeMock, prévu par beta/compte.js).
// Il imite la forme des réponses de supabase-js ({ data, error, count }) et transmet chaque demande
// au faux serveur des tests (window.__teeBase), qui l'exécute sur la base de test locale.
// Sans réseau (mode avion), il répond comme supabase-js : « Failed to fetch ».
(() => {
  const CLE = 'tee.test.session';
  const lire = () => { try { return JSON.parse(localStorage.getItem(CLE)); } catch (e) { return null; } };
  const ecrire = s => { try { s ? localStorage.setItem(CLE, JSON.stringify(s)) : localStorage.removeItem(CLE); } catch (e) {} };
  const appel = async st => {
    if (navigator.onLine === false) return { data: null, error: { message: 'TypeError: Failed to fetch', code: '' } };
    st.uid = lire()?.user?.id || null;
    return window.__teeBase(st);
  };
  const requete = table => {
    const st = { k: 'table', table, op: 'select', sel: '*', filtres: [], ordre: [] };
    const f = op => (c, v) => { st.filtres.push([op, c, v]); return b; };
    const b = {
      select(c = '*', o = {}) { if (st.op === 'select') { st.sel = c; if (o.count) st.compte = o.count; if (o.head) st.tete = true; } return b; },
      eq: f('eq'), neq: f('neq'), gt: f('gt'), gte: f('gte'), lt: f('lt'), lte: f('lte'), like: f('like'), ilike: f('ilike'), is: f('is'), in: f('in'),
      order(c, o = {}) { st.ordre.push([c, o.ascending !== false]); return b; },
      limit(n) { st.limite = n; return b; },
      range(a, z) { st.plage = [a, z]; return b; },
      maybeSingle() { st.un = 'peut'; return b; },
      single() { st.un = 'un'; return b; },
      insert(v) { st.op = 'insert'; st.v = v; return b; },
      update(v) { st.op = 'update'; st.v = v; return b; },
      delete() { st.op = 'delete'; return b; },
      then(ok, ko) { return appel(st).then(ok, ko); },
    };
    return b;
  };
  const indispo = async () => ({ data: null, error: { message: 'Indisponible dans le banc de test' } });
  window.__teeMock = {
    auth: {
      async getSession() { const s = lire(); return { data: { session: s }, error: null }; },
      async getUser() { const s = lire(); return s ? appel({ k: 'auth', op: 'utilisateur' }) : { data: { user: null }, error: null }; },
      async signInWithOtp(v) { return appel({ k: 'auth', op: 'otp', email: v.email }); },
      async verifyOtp(v) {
        const r = await appel({ k: 'auth', op: 'verify', email: v.email, token: v.token, type: v.type });
        if (r.data?.user) ecrire({ user: r.data.user });
        return r;
      },
      async updateUser(v) { return appel({ k: 'auth', op: 'updateUser', email: v?.email }); },
      async signInWithPassword(v) { return appel({ k: 'auth', op: 'motdepasse', email: v.email }); },
      async signInAnonymously() { const r = await appel({ k: 'auth', op: 'anon' }); if (r.data?.user) ecrire({ user: r.data.user }); return r; },
      signInWithPasskey: indispo, registerPasskey: indispo, signInWithOAuth: indispo,
      async signOut() { ecrire(null); return { error: null }; },
      onAuthStateChange() { return { data: { subscription: { unsubscribe() {} } } }; },
    },
    from: requete,
    rpc(nom, args = {}) { return { then: (ok, ko) => appel({ k: 'rpc', nom, args }).then(ok, ko) }; },
    channel() { const c = { on() { return c; }, subscribe() { return c; }, send() {}, unsubscribe() {} }; return c; },
    removeChannel() {},
  };
})();
