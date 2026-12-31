/* Login Google + Firestore. Os dados sobem cifrados com a senha do app. */
(() => {
  const FB = { apiKey: 'AIzaSyDIO55YRJNBz5513cVov6cXyLOM5uiB8cE', authDomain: 'meu-treino-6b5ee.firebaseapp.com', projectId: 'meu-treino-6b5ee', storageBucket: 'meu-treino-6b5ee.firebasestorage.app', messagingSenderId: '658784412242', appId: '1:658784412242:web:2c5631e66b817dbf3d358b' };
  let app = null, user = null, msg = '', timer = null, unsub = null, lastT = 0, chain = Promise.resolve(), antiga = null, pedindo = false, carregando = false;
  const BASE = () => K() + '_base';
  const ref = () => app.firestore().collection('usuarios').doc(user.uid).collection('partes').doc(CFG.id);
  const canon = v => Array.isArray(v) ? (v.every(x => x && x.id) ? [...v].sort((a, b) => a.id.localeCompare(b.id)) : v).map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, canon(v[k])])) : v;
  const igual = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));
  window.juntar3 = (base, meu, nuvem) => {
    const b = base || blank(), esc = (o, m, t) => igual(m ?? null, o ?? null) ? t : m, out = blank();
    CFG.colecoes.forEach(c => {
      const map = l => new Map((l || []).map(x => [x.id, x])), o = map(b[c]), m = map(meu[c]), t = map(nuvem[c]);
      out[c] = [...new Set([...m.keys(), ...t.keys()])].map(id => {
        const ob = o.get(id), eu = m.get(id), la = t.get(id), r = esc(ob, eu, la);
        if (!r || !eu || !la) return r;
        const junto = { ...r };
        if (eu.feitos || la.feitos) junto.feitos = [...new Set([...(eu.feitos || []), ...(la.feitos || [])])].filter(d => { const antes = ob?.feitos?.includes(d); return antes ? eu.feitos?.includes(d) && la.feitos?.includes(d) : true; }).sort();
        if (eu.exc || la.exc) { const x = {}; new Set([...Object.keys(eu.exc || {}), ...Object.keys(la.exc || {})]).forEach(d => { const v = esc(ob?.exc?.[d], eu.exc?.[d], la.exc?.[d]); if (v !== undefined) x[d] = v; }); junto.exc = x; }
        return junto;
      }).filter(Boolean);
    });
    const o = b.cfg || {}, m = meu.cfg || {}, t = nuvem.cfg || {};
    new Set([...Object.keys(m), ...Object.keys(t)]).forEach(k => { const v = esc(o[k], m[k], t[k]); if (v !== undefined) out.cfg[k] = v; });
    return out;
  };
  const lerBase = async () => { try { const o = JSON.parse(localStorage.getItem(BASE())); return o.uid === user.uid ? await abrir(o, key) : null; } catch (e) { return null; } };
  const ocupado = () => $('#dlg').open || /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName || '');
  const agendar = ms => { clearTimeout(timer); if (user && !locked) timer = setTimeout(() => chain = chain.then(sync), ms); };
  async function adotar(remoto) {
    const s = unb64(remoto.salt);
    const tenta = async pass => { const k = await makeKey(pass, s), d = await abrir(remoto, k); key = k; salt = s; if (pass !== secret) localStorage.removeItem(BIO()); secret = pass; localStorage.removeItem(BASE()); await save(); return d; };
    try { return await tenta(secret); } catch (e) { }
    if (pedindo || $('#dlg').open) return null;
    pedindo = true;
    form('Senha do outro aparelho', [{ k: 'p', t: 'Os dados na sua conta usam outra senha. Digite-a (passa a valer aqui também).', tipo: 'password', req: true }], {}, v => { tenta(v.p).then(() => agendar(0), () => alert('Senha incorreta.')); });
    $('#dlg').addEventListener('close', () => pedindo = false, { once: true });
    return null;
  }
  async function sync() {
    if (!user || locked || !key) return;
    if (ocupado()) return agendar(3000);
    const u = user;
    try {
      const snap = await ref().get({ source: 'server' });
      if (locked || user !== u) return;
      const remoto = snap.exists ? snap.data() : null;
      let deles = null, regravar = false;
      if (remoto) {
        if (antiga && remoto.salt === b64(antiga.salt)) { deles = await abrir(remoto, await makeKey(antiga.pass, antiga.salt)).catch(() => null); regravar = !!deles; }
        if (!deles) deles = remoto.salt === b64(salt) ? await abrir(remoto, key).catch(() => adotar(remoto)) : await adotar(remoto);
        if (!deles) return;
      }
      if (locked) return;
      const base = await lerBase(), antes = JSON.stringify(db);
      const outra = JSON.parse(localStorage.getItem(BASE()) || 'null');
      if (!base && outra && outra.uid !== u.uid && deles && !confirm('Esta é outra conta Google. Juntar os dados deste aparelho com os dela?')) return app.auth().signOut();
      const junto = deles ? juntar3(base, JSON.parse(antes), deles) : JSON.parse(antes);
      if (!deles || regravar || !igual(junto, Object.assign(blank(), deles))) {
        const blob = { ...await lacrar(junto), t: Date.now() };
        await app.firestore().runTransaction(async tx => { const cur = await tx.get(ref()); if ((cur.exists ? cur.data().t : 0) !== (remoto ? remoto.t : 0)) throw new Error('mudou'); tx.set(ref(), blob); });
        lastT = blob.t;
      } else lastT = remoto.t;
      if (locked) return;
      antiga = null;
      if (JSON.stringify(db) !== antes || ocupado()) return agendar(1500);
      localStorage.setItem(BASE(), JSON.stringify({ uid: u.uid, ...await lacrar(junto) }));
      if (!igual(junto, JSON.parse(antes))) { db = junto; await save(); }
      msg = 'Salvo na nuvem às ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      if (!ocupado()) render();
    } catch (e) {
      if (e.message === 'mudou') return agendar(1000);
      console.warn(e); msg = e.code === 'permission-denied' ? 'A nuvem recusou o acesso (ver regras do Firebase).' : 'Sem conexão; envio depois.';
      if (!ocupado()) render();
    }
  }
  const ouvir = () => { unsub?.(); unsub = null; if (user && !locked) unsub = ref().onSnapshot(d => { if (d.exists && d.data().t !== lastT && !d.metadata.hasPendingWrites) agendar(500); }, () => { }); };
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(); }; document.head.appendChild(s); });
  async function carregar() {
    if (app || carregando || !location.protocol.startsWith('http')) return;
    carregando = true;
    try {
      if (!window.firebase) for (const m of ['app', 'auth', 'firestore']) await script(`https://www.gstatic.com/firebasejs/13.5.1/firebase-${m}-compat.js`);
      app = firebase.apps.find(a => a.name === CFG.id) || firebase.initializeApp(FB, CFG.id);
      app.auth().onAuthStateChanged(x => { user = x; msg = ''; if (x) { picking = 0; ouvir(); agendar(0); } else { unsub?.(); unsub = null; } if (!locked && !ocupado()) render(); });
    } catch (e) { }
    carregando = false;
  }
  function entrar() {
    if (!app) { carregar(); return alert('Sem conexão com o login. Verifique a internet e tente de novo.'); }
    picking = Date.now();
    app.auth().signInWithPopup((()=>{const g=new firebase.auth.GoogleAuthProvider();g.setCustomParameters({prompt:'select_account'});return g})()).catch(e => { picking = 0; if (!/popup-closed|cancelled-popup/.test(e.code || '')) alert('Não foi possível entrar (' + (e.code || e.message) + ').'); });
  }
/* ajuda quando a conta Google não aparece (comum em app instalado pelo Samsung Internet) */
function ajudaLogin(){return /Android/.test(navigator.userAgent)?'<details style="margin-top:10px;font-size:14px;text-align:left"><summary>Sua conta Google não aparece?</summary><p>1. Abra o Chrome, entre em gmail.com e ative a sua conta do celular.</p><p>2. Abra este app no Chrome e toque em Entrar com Google.</p><p>3. Se funcionar, instale o app pelo Chrome.</p><p><a style="color:inherit;text-decoration:underline" href="intent://'+location.host+location.pathname+'#Intent;scheme=https;package=com.android.chrome;end">Abrir no Chrome</a></p></details>':''}
  window.nuvemCaixa = () => !location.protocol.startsWith('http') ? vazio('O login Google funciona no endereço publicado, não na prévia.')
    : user ? vazio(esc(user.email) + '<br>' + esc(msg || 'Sincronizando…')) + `<div class="acts">${bt('Sincronizar agora', () => agendar(0))}${bt('Sair da conta', () => { if (confirm('Sair? Os dados continuam neste aparelho.')) app.auth().signOut(); })}</div>`
      : vazio('Use no celular e no PC. Use a mesma senha do app nos dois.') + `<div class="acts">${bt('Entrar com Google', entrar, 'pri')}</div>` + ajudaLogin();
  window.nuvemSalvar = () => agendar(2500);
  window.nuvemAbrir = () => { carregar(); if (user) { ouvir(); agendar(300); } };
  window.nuvemParar = () => { clearTimeout(timer); unsub?.(); unsub = null; msg = ''; };
  window.nuvemTroca = (pass, s) => antiga = antiga || { pass, salt: s };
  addEventListener('online', () => { carregar(); agendar(500); });
})();
