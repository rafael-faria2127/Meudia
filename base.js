/* Base comum: senha, digital, cifra, backup, telas e nuvem */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const hoje = () => iso(new Date());
const data = s => new Date(s + 'T12:00:00');
const addDias = (s, n) => { const d = data(s); d.setDate(d.getDate() + n); return iso(d); };
const addMeses = (s, n) => { const d = data(s), dia = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(dia, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return iso(d); };
const dias = (a, b) => Math.round((data(b) - data(a)) / 864e5);
const br = s => s ? s.split('-').reverse().join('/') : '';
const num = v => { const t = String(v ?? '').replace(/[^\d,.-]/g, ''); return Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : /^-?\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, '') : t) || 0; };
const brl = v => num0(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const num0 = v => typeof v === 'number' ? v : num(v);
const dec = (v, n = 1) => v.toLocaleString('pt-BR', { maximumFractionDigits: n });
const quando = d => { const n = dias(hoje(), d); return n === 0 ? 'hoje' : n === 1 ? 'amanhã' : n === -1 ? 'ontem' : n > 0 ? `em ${n} dias` : `há ${-n} dias`; };

/* ---------- ícones (traço único, 24x24) ---------- */
const ICONES = {
  inicio: 'M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6', bomba: 'M4 21V5a2 2 0 012-2h6a2 2 0 012 2v16M3 21h12M6 10h6M14 9h2a2 2 0 012 2v5a1.5 1.5 0 003 0V9l-3-3',
  chave: 'M14.5 6a4.5 4.5 0 00-5.900 5.900L3 17.5 6.500 21l5.600-5.600A4.500 4.500 0 0018 9.500l-3 3-3.500-3.500 3-3z', doc: 'M6 3h8l5 5v13H6zM14 3v5h5M9 13h6M9 17h6',
  livro: 'M12 6c-2-2-5-2-8-1v14c3-1 6-1 8 1 2-2 5-2 8-1V5c-3-1-6-1-8 1zm0 0v14', ajustes: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4',
  moto: 'M5 19a3 3 0 100-6 3 3 0 000 6zm14 0a3 3 0 100-6 3 3 0 000 6zM5 16l4-6h6l4 6M9 10H6M15 10l-2-4h3', carro: 'M5 16v3M19 16v3M3 16v-4l2.500-6h13L21 12v4zM3 12h18M7 14h.01M17 14h.01',
  dinheiro: 'M3 6h18v12H3zM12 15a3 3 0 100-6 3 3 0 000 6zM6 9v.01M18 15v.01', pino: 'M12 21s7-6 7-11a7 7 0 10-14 0c0 5 7 11 7 11zm0-9a2 2 0 100-4 2 2 0 000 4z',
  rota: 'M6 19a2 2 0 100-4 2 2 0 000 4zm12-10a2 2 0 100-4 2 2 0 000 4zM8 17h7a3 3 0 000-6H9a3 3 0 010-6h7', lista: 'M9 4h6v3H9zM9 5H5v16h14V5h-4M9 12h6M9 16h4',
  calendario: 'M4 6h16v15H4zM4 10h16M8 3v4M16 3v4', editar: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4', certo: 'M5 12l5 5 9-10', circulo: 'M12 21a9 9 0 100-18 9 9 0 000 18z',
  cadeado: 'M6 11h12v10H6zM8 11V8a4 4 0 018 0v3', sol: 'M12 16a4 4 0 100-8 4 4 0 000 8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500L19 19M5 19l1.500-1.500M17.500 6.500L19 5',
  tarefa: 'M4 4h16v16H4zM8 12l3 3 5-6', fogo: 'M12 3c1 4 6 6 6 11a6 6 0 01-12 0c0-3 2-4 3-6 1 1 1 2 1 3 2-2 3-5 2-8z', relogio: 'M12 21a8 8 0 100-16 8 8 0 000 16zM12 9v4l3 2M9 2h6'
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${ICONES[n]}"/></svg>`;

let CFG, db, tab, key = null, salt = null, secret = null, locked = true, seen = Date.now(), tries = 0, waitUntil = 0, queue = Promise.resolve(), acoes = [], picking = 0;
const SEGURO = !!(window.crypto && crypto.subtle);
const blank = () => { const o = { v: 1, app: CFG.id, cfg: {} }; CFG.colecoes.forEach(c => o[c] = []); return o; };
const K = () => 'rf_' + CFG.id;
const ler = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const stored = () => ler(K());

/* ---------- cifra ---------- */
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function makeKey(pass, s) {
  const b = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: s, iterations: 310000, hash: 'SHA-256' }, b, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function lacrar(o, k = key, s = salt) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const d = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(JSON.stringify(o))));
  return { enc: 1, salt: b64(s), iv: b64(iv), data: b64(d) };
}
const abrir = async (o, k) => JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(o.iv) }, k, unb64(o.data))));
function save() {
  if (!SEGURO) { localStorage.setItem(K(), JSON.stringify(db)); return Promise.resolve(); }
  if (!key) return queue;
  const k = key, s = salt, copia = JSON.parse(JSON.stringify(db));
  queue = queue.then(async () => { localStorage.setItem(K(), JSON.stringify(await lacrar(copia, k, s))); window.nuvemSalvar?.(); })
    .catch(() => alert('Não consegui salvar neste navegador. Não use aba anônima e faça um backup.'));
  return queue;
}
const commit = () => { save(); render(); };

/* ---------- digital (WebAuthn PRF) ---------- */
const BIO = () => K() + '_digital';
async function prf(id, s) {
  const r = await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), rpId: location.hostname, allowCredentials: [{ type: 'public-key', id }], userVerification: 'required', extensions: { prf: { eval: { first: s } } } } });
  const out = r.getClientExtensionResults().prf?.results?.first;
  if (!out) throw new Error('sem prf');
  return crypto.subtle.importKey('raw', out, 'AES-GCM', false, ['encrypt', 'decrypt']);
}
async function ativarDigital() {
  const pass = secret; picking = Date.now();
  try {
    const s = crypto.getRandomValues(new Uint8Array(32));
    const c = await navigator.credentials.create({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { name: CFG.nome, id: location.hostname }, user: { id: crypto.getRandomValues(new Uint8Array(16)), name: CFG.nome, displayName: CFG.nome }, pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' }, extensions: { prf: {} } } });
    if (!c.getClientExtensionResults().prf?.enabled) throw new Error('sem prf');
    const id = new Uint8Array(c.rawId), k = await prf(id, s), iv = crypto.getRandomValues(new Uint8Array(12));
    const d = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(pass)));
    localStorage.setItem(BIO(), JSON.stringify({ id: b64(id), s: b64(s), iv: b64(iv), data: b64(d) })); toast('Digital ativada'); render();
  } catch (e) { alert('Não deu para ativar a digital neste aparelho ou navegador. A senha continua funcionando.'); }
  picking = 0;
}
async function senhaPelaDigital() {
  const o = ler(BIO()), k = await prf(unb64(o.id), unb64(o.s));
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(o.iv) }, k, unb64(o.data)));
}

/* ---------- bloqueio ---------- */
function bloquear() {
  if (!SEGURO) return;
  locked = true; window.nuvemParar?.(); key = null; secret = null; db = blank(); acoes = [];
  const d = $('#dlg'); if (d.open) d.close(); d.innerHTML = ''; $('#toast')?.remove();
  $('#app').innerHTML = ''; $('#nav').innerHTML = '';
  const novo = !stored()?.enc, el = $('#lock'); el.hidden = false;
  const campo = (i, t) => `<label for="${i}">${t}</label><input id="${i}" type="password" autocomplete="off" required>`;
  el.innerHTML = `<form><div class="logo">${ic(CFG.logo)}</div><h1>${CFG.nome}</h1><p>${novo ? 'Crie uma senha com 6 caracteres ou mais. Ela protege seus dados.' : 'Digite sua senha para entrar.'}</p>
  ${!novo && ler(BIO()) ? '<button type="button" id="dig">Entrar com digital</button>' : ''}${campo('p1', 'Senha')}${novo ? campo('p2', 'Repita a senha') : ''}
  <p id="err" role="alert"></p><button class="pri">${novo ? 'Criar senha e entrar' : 'Entrar'}</button>
  ${novo ? '<p class="small" style="color:#c4d0e6">Anote a senha. Sem ela, só um backup recupera os dados.</p>' : '<button type="button" class="link" id="forgot">Esqueci a senha</button>'}</form>`;
  const erro = t => el.querySelector('#err').textContent = t;
  const entrar = () => { tries = 0; locked = false; seen = Date.now(); el.hidden = true; el.innerHTML = ''; boot(); };
  const abreCom = async pass => { const o = stored(), s = unb64(o.salt), k = await makeKey(pass, s); db = Object.assign(blank(), await abrir(o, k)); key = k; salt = s; secret = pass; };
  el.querySelector('form').onsubmit = async e => {
    e.preventDefault();
    const pass = el.querySelector('#p1').value, b = el.querySelector('.pri');
    if (novo && pass.length < 6) return erro('Use 6 caracteres ou mais.');
    if (novo && pass !== el.querySelector('#p2').value) return erro('As senhas estão diferentes.');
    if (Date.now() < waitUntil) return erro(`Muitas tentativas. Espere ${Math.ceil((waitUntil - Date.now()) / 1000)} segundos.`);
    b.disabled = true;
    try {
      if (novo) { db = Object.assign(blank(), stored() || {}); salt = crypto.getRandomValues(new Uint8Array(16)); key = await makeKey(pass, salt); secret = pass; await save(); }
      else await abreCom(pass);
    } catch (x) { b.disabled = false; if (++tries >= 5) waitUntil = Date.now() + 30000 * (tries - 4); return erro('Senha incorreta.'); }
    entrar();
  };
  const g = el.querySelector('#dig');
  if (g) g.onclick = async () => { try { await abreCom(await senhaPelaDigital()); } catch (x) { return erro('Não consegui ler a digital. Use a senha.'); } entrar(); };
  const f = el.querySelector('#forgot');
  if (f) f.onclick = () => { if (confirm('Sem a senha não dá para ler os dados. Apagar TUDO deste aparelho e criar outra senha?')) { ['', '_digital', '_base'].forEach(x => localStorage.removeItem(K() + x)); bloquear(); } };
}

/* ---------- janelas e formulários ---------- */
function toast(t) { $('#toast')?.remove(); const d = document.createElement('div'); d.id = 'toast'; d.setAttribute('role', 'status'); d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2600); }
/* campos: {k,t,tipo:text|number|money|date|time|select|check|area|password|days,op:[[v,rótulo]],req,v} */
function form(titulo, campos, valores, salvar, apagar) {
  const d = $('#dlg'), v = f => valores?.[f.k] ?? f.v ?? '';
  const campo = f => {
    const id = 'f_' + f.k, r = f.req ? 'required' : '';
    if (f.tipo === 'check') return `<label class="ck"><input type="checkbox" id="${id}" ${v(f) ? 'checked' : ''}>${f.t}</label>`;
    if (f.tipo === 'days') return `<label>${f.t}</label><div class="chips" id="${id}">${['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((n, i) => `<label class="ck" style="flex:none"><input type="checkbox" value="${i}" ${(v(f) || []).includes(i) ? 'checked' : ''}>${n}</label>`).join('')}</div>`;
    const lab = `<label for="${id}">${f.t}</label>`;
    if (f.tipo === 'select') return lab + `<select id="${id}" ${r}>${f.op.map(o => { const [a, b] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(a)}" ${String(v(f)) === String(a) ? 'selected' : ''}>${esc(b)}</option>`; }).join('')}</select>`;
    if (f.tipo === 'area') return lab + `<textarea id="${id}" rows="4" ${r}>${esc(v(f))}</textarea>`;
    const dm = f.tipo === 'money' || f.tipo === 'number';
    return lab + `<input id="${id}" type="${dm ? 'text' : f.tipo || 'text'}" ${dm ? 'inputmode="decimal"' : ''} value="${esc(dm && typeof v(f) === 'number' ? String(v(f)).replace('.', ',') : v(f))}" ${r}>`;
  };
  d.innerHTML = `<form><h2>${esc(titulo)}</h2>${campos.map(campo).join('')}<div class="acts"><button type="button" data-x>Cancelar</button><button class="pri">Salvar</button></div>${apagar ? '<div class="acts"><button type="button" class="bad" data-del>Excluir</button></div>' : ''}</form>`;
  d.querySelector('[data-x]').onclick = () => d.close();
  if (apagar) d.querySelector('[data-del]').onclick = () => { if (confirm('Excluir de vez?')) { d.close(); apagar(); commit(); } };
  d.querySelector('form').onsubmit = e => {
    e.preventDefault(); const o = {};
    campos.forEach(f => {
      const el = d.querySelector('#f_' + f.k);
      o[f.k] = f.tipo === 'check' ? el.checked : f.tipo === 'days' ? [...el.querySelectorAll('input:checked')].map(x => +x.value) : f.tipo === 'money' || f.tipo === 'number' ? (el.value.trim() === '' ? '' : num(el.value)) : el.value.trim();
    });
    if (salvar(o) === false) return; d.close(); commit(); toast('Salvo');
  };
  d.showModal();
}
/* editar ou criar registro de uma coleção */
function editar(col, titulo, campos, item, padrao = {}, depois) {
  form((item ? 'Editar ' : 'Novo: ') + titulo, campos, item || padrao, o => {
    const novo = { ...(item || { id: uid(), ...padrao }), ...o };
    if (item) db[col] = db[col].map(x => x.id === item.id ? novo : x); else db[col].push(novo);
    depois?.(novo);
  }, item ? () => db[col] = db[col].filter(x => x.id !== item.id) : null);
}
const bt = (rot, fn, cls = '') => { acoes.push(fn); return `<button type="button" class="${cls}" data-a="${acoes.length - 1}">${rot}</button>`; };
const linha = (t, r, fn) => fn ? bt(`<span class="t">${t}</span><span class="r">${r ?? ''}</span>`, fn, 'row') : `<div class="row"><span class="t">${t}</span><span class="r">${r ?? ''}</span></div>`;
const caixa = (titulo, corpo, extra = '') => `<section class="box ${extra}">${titulo ? `<h2>${titulo}</h2>` : ''}${corpo}</section>`;
const vazio = t => `<p class="small">${t}</p>`;
const grafico = (pares, fmt) => { if (!pares.some(p => p[1])) return vazio('O gráfico aparece quando houver registros.'); const m = Math.max(1, ...pares.map(p => p[1])); return `<div class="chart">${pares.map(([n, v]) => `<div title="${n}: ${fmt(v)}"><span>${v ? fmt(v) : ''}</span><i style="height:${v / m * 75}%"></i><span>${n}</span></div>`).join('')}</div>`; };

/* ---------- arquivos: backup, agenda, planilha ---------- */
function baixar(nome, texto, tipo) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([texto], { type: tipo })); a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
async function backup() { baixar(`${CFG.id}-backup-${hoje()}.json`, JSON.stringify(SEGURO ? await lacrar(db) : db), 'application/json'); db.cfg.ultimoBackup = hoje(); commit(); }
const validar = o => o && typeof o === 'object' && (!o.app || o.app === CFG.id) && CFG.colecoes.some(c => Array.isArray(o[c])) && CFG.colecoes.every(c => !o[c] || (Array.isArray(o[c]) && o[c].every(x => x && /^[\w-]+$/.test(x.id))));
function importar(o) {
  if (!validar(o)) return alert(`Este arquivo não é um backup do app ${CFG.nome}.`);
  const aplicar = modo => {
    if (modo === 'juntar') { CFG.colecoes.forEach(c => { const ids = new Set(db[c].map(x => x.id)); db[c].push(...(o[c] || []).filter(x => !ids.has(x.id))); }); db.cfg = { ...o.cfg, ...db.cfg }; }
    else db = Object.assign(blank(), o);
    commit(); toast('Dados importados');
  };
  if (CFG.colecoes.every(c => !db[c].length)) return aplicar('trocar');
  form('Como importar?', [{ k: 'm', t: 'Já existem dados neste app', tipo: 'select', op: [['juntar', 'Juntar com o que já tenho'], ['trocar', 'Apagar o atual e usar o arquivo']] }], {}, v => { setTimeout(() => aplicar(v.m)); });
}
async function importarArquivo(file) {
  let o; try { o = JSON.parse(await file.text()); } catch (e) { return alert('Arquivo inválido.'); }
  if (!o.enc) return importar(o);
  try { return importar(await abrir(o, key)); } catch (e) { }
  form('Senha do backup', [{ k: 'p', t: 'Senha usada quando o backup foi criado', tipo: 'password', req: true }], {}, v => { makeKey(v.p, unb64(o.salt)).then(k => abrir(o, k)).then(importar, () => alert('Senha incorreta.')); });
}
/* eventos: {titulo, data, hora?, fim?, semanal?:[dias], ate?, aviso?:minutos} */
function ics(eventos) {
  const t = s => String(s).replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n'), dt = s => s.replace(/-/g, ''), hr = h => h.replace(':', '') + '00';
  const carimbo = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const linhas = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//RF//' + CFG.id + '//PT-BR', 'CALSCALE:GREGORIAN'];
  eventos.forEach(e => {
    linhas.push('BEGIN:VEVENT', 'UID:' + e.id + '@' + CFG.id, 'DTSTAMP:' + carimbo, 'SUMMARY:' + t(e.titulo));
    if (e.hora) { const fim = e.fim && e.fim > e.hora ? e.fim : (String(Math.min(23, +e.hora.slice(0, 2) + 1)).padStart(2, '0') + e.hora.slice(2)); linhas.push(`DTSTART:${dt(e.data)}T${hr(e.hora)}`, `DTEND:${dt(e.data)}T${hr(fim)}`); }
    else linhas.push('DTSTART;VALUE=DATE:' + dt(e.data), 'DTEND;VALUE=DATE:' + dt(addDias(e.data, 1)));
    if (e.semanal?.length) linhas.push('RRULE:FREQ=WEEKLY;BYDAY=' + e.semanal.map(i => ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][i]).join(',') + (e.ate ? ';UNTIL=' + dt(e.ate) + 'T235959' : ''));
    linhas.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + t(e.titulo), 'TRIGGER:' + (e.hora ? '-PT' + (e.aviso ?? 30) + 'M' : '-PT15H'), 'END:VALARM', 'END:VEVENT');
  });
  linhas.push('END:VCALENDAR');
  return linhas.join('\r\n');
}
function csv(nome, linhas) { const c = v => { let s = String(v ?? ''); if (/^[=+@-]/.test(s) && typeof v !== 'number') s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; }; baixar(nome, '\ufeff' + linhas.map(l => l.map(c).join(';')).join('\r\n'), 'text/csv'); }

/* ---------- ajustes comuns ---------- */
function vAjustesBase() {
  const b = db.cfg.ultimoBackup;
  return caixa('Conta Google e sincronização', window.nuvemCaixa ? window.nuvemCaixa() : vazio('Disponível quando o app estiver publicado.'))
    + caixa('Backup', vazio(b ? `Último backup ${quando(b)} (${br(b)}).` : 'Você ainda não fez backup.') + `<div class="acts">${bt('Exportar backup', backup, 'pri')}${bt('Importar arquivo', () => { picking = Date.now(); $('#arq').click(); })}</div>` + vazio(SEGURO ? 'O backup sai protegido pela sua senha.' : 'Este modo de abrir não permite senha: o backup sai sem proteção.'))
    + caixa('Segurança', SEGURO ? vazio('Bloqueia ao fechar, atualizar ou após o tempo sem uso.') + `<div class="acts">${[5, 10].map(m => bt(((db.cfg.min || 5) === m ? '✓ ' : '') + m + ' min', () => { db.cfg.min = m; commit(); })).join('')}</div><div class="acts">${window.PublicKeyCredential && location.protocol === 'https:' ? (ler(BIO()) ? bt('Desativar digital', () => { localStorage.removeItem(BIO()); render(); }) : bt('Ativar digital', ativarDigital)) : ''}${bt('Trocar senha', trocarSenha)}${bt('Bloquear agora', bloquear)}</div>` : vazio('Senha indisponível neste modo. No endereço publicado ela é exigida.'))
    + caixa('Aparência', `<div class="acts">${[['', 'Automático'], ['light', 'Claro'], ['dark', 'Escuro']].map(([v, n]) => bt(((db.cfg.tema || '') === v ? '✓ ' : '') + n, () => { db.cfg.tema = v; commit(); })).join('')}</div>`)
    + webCaixa() + caixa('Instalar no celular', vazio('No Chrome do Android: menu ⋮ → “Adicionar à tela inicial” ou “Instalar app”.'));
}
function trocarSenha() {
  form('Trocar senha', [{ k: 'a', t: 'Senha atual', tipo: 'password', req: true }, { k: 'n', t: 'Nova senha (6 ou mais)', tipo: 'password', req: true }, { k: 'r', t: 'Repita a nova', tipo: 'password', req: true }], {}, v => {
    if (v.a !== secret) { alert('Senha atual incorreta.'); return false; }
    if (v.n.length < 6 || v.n !== v.r) { alert('A nova senha precisa ter 6 ou mais e ser igual nos dois campos.'); return false; }
    (async () => { const s = crypto.getRandomValues(new Uint8Array(16)), k = await makeKey(v.n, s); window.nuvemTroca?.(secret, salt); key = k; salt = s; secret = v.n; localStorage.removeItem(BIO()); await save(); toast('Senha trocada. Ative a digital de novo.'); })();
  });
}

/* ---------- navegação e início ---------- */
function render() {
  if (locked) return;
  const t = db.cfg.tema || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  document.documentElement.dataset.theme = t;
  acoes = [];
  const p = CFG.telas.find(x => x.id === tab) || CFG.telas[0];
  $('#app').innerHTML = `<div class="top"><h1>${p.titulo || p.nome}</h1>${SEGURO ? bt(ic('cadeado') + '<span class="sr">Bloquear</span>', bloquear, 'icone') : ''}</div>` + p.ver();
  $('#nav').innerHTML = `<strong>${CFG.nome}</strong>` + CFG.telas.map(x => bt(`<span>${ic(x.icone)}</span>${x.nome}`, () => ir(x.id), x.id === p.id ? 'on' : '')).join('');
}
const ir = id => { tab = id; render(); scrollTo(0, 0); };
function boot() { if (locked) return; CFG.aoAbrir?.(); render(); window.nuvemAbrir?.(); setTimeout(() => atualizarWeb(), 1500); }
function iniciar(cfg) {
  CFG = cfg; db = blank(); tab = cfg.telas[0].id;
  document.addEventListener('click', e => { const b = e.target.closest('button[data-a]'); if (b) acoes[b.dataset.a]?.(); });
  $('#arq').addEventListener('change', e => { const f = e.target.files[0]; if (f) importarArquivo(f); e.target.value = ''; picking = 0; });
  const parado = () => !locked && Date.now() - seen > (db.cfg.min === 10 ? 10 : 5) * 60000;
  ['pointerdown', 'keydown', 'touchstart', 'scroll', 'wheel'].forEach(ev => document.addEventListener(ev, () => { if (parado()) bloquear(); else seen = Date.now(); }, { capture: true, passive: true }));
  setInterval(() => { if (parado()) bloquear(); }, 15000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && parado()) bloquear(); });
  addEventListener('pagehide', () => { if (!locked && !picking) bloquear(); });
  if (SEGURO) bloquear(); else { locked = false; $('#lock').hidden = true; db = Object.assign(blank(), stored() || {}); boot(); }
  ligarWeb();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    const tinha = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').then(r => { if (!r) return; r.update().catch(() => {}); setInterval(() => r.update().catch(() => {}), 36e5); });
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!tinha) return; if (locked) location.reload(); else toast('App atualizado. Feche e abra de novo.'); });
  }
  navigator.storage?.persist?.();
}
