/* ---------- dados da internet: busca ao entrar, ao voltar a conexão e a cada 6 h; guarda o último valor ---------- */
let webRodando = false;
async function pegar(url) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 12000);
  try { const r = await fetch(url, { signal: c.signal, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' }); if (!r.ok) throw new Error(r.status); return await r.json(); }
  finally { clearTimeout(t); }
}
const livre = () => !$('#dlg').open && !/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName || '');
async function atualizarWeb(forcar) {
  if (locked || webRodando || !navigator.onLine) { if (forcar && !navigator.onLine) toast('Sem internet agora'); return; }
  if (!forcar && Date.now() - (db.cfg.webEm || 0) < 6 * 36e5) return;
  webRodando = true; if (forcar) toast('Atualizando…');
  const tarefas = [tempoWeb, ...(CFG.fontes || [])], falhas = [], antes = JSON.stringify(db);
  for (const f of tarefas) { try { await f(forcar); } catch (e) { falhas.push(f.rotulo || 'internet'); } if (locked) { webRodando = false; return; } }
  db.cfg.webFalhas = [...new Set(falhas)];
  if (!falhas.length) db.cfg.webEm = Date.now();
  webRodando = false;
  if (JSON.stringify(db) !== antes) { save(); if (livre()) render(); }
  if (forcar) toast(falhas.length ? 'Não respondeu: ' + db.cfg.webFalhas.join(', ') : 'Tudo atualizado');
}
/* tempo (Open-Meteo): só a cidade digitada é enviada */
async function tempoWeb() {
  const c = db.cfg.cidade; if (!c) return;
  const j = await pegar(`https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=America%2FSao_Paulo&forecast_days=3`);
  db.cfg.tempo = { dias: j.daily.time.map((d, i) => ({ d, max: Math.round(j.daily.temperature_2m_max[i]), min: Math.round(j.daily.temperature_2m_min[i]), chuva: j.daily.precipitation_probability_max[i] ?? 0 })) };
}
tempoWeb.rotulo = 'previsão do tempo';
function escolherCidade() {
  form('Previsão do tempo', [{ k: 'n', t: 'Sua cidade', req: true }], { n: db.cfg.cidade?.nome || '' }, o => {
    pegar('https://geocoding-api.open-meteo.com/v1/search?count=5&language=pt&countryCode=BR&name=' + encodeURIComponent(o.n)).then(j => {
      const l = j.results || []; if (!l.length) return alert('Não achei essa cidade.');
      form('Qual delas?', [{ k: 'i', t: 'Cidade', tipo: 'select', op: l.map((x, i) => [i, `${x.name} · ${x.admin1 || ''}`]) }], {}, s => { const x = l[+s.i]; db.cfg.cidade = { nome: x.name, lat: x.latitude, lon: x.longitude }; delete db.cfg.tempo; setTimeout(() => atualizarWeb(true)); });
    }).catch(() => alert('Sem resposta agora. Tente de novo com internet.'));
  });
}
function tempoCaixa() {
  const c = db.cfg.cidade, t = db.cfg.tempo?.dias?.filter(x => x.d >= hoje());
  if (!c) return caixa('Previsão do tempo', vazio('Informe sua cidade para ver se vai chover.') + `<div class="acts">${bt('Escolher cidade', escolherCidade)}</div>`);
  return caixa('Tempo em ' + esc(c.nome), (t?.length ? t.map(x => linha(`${x.d === hoje() ? 'Hoje' : quando(x.d) === 'amanhã' ? 'Amanhã' : br(x.d)}<div class="small ${x.chuva >= 60 ? 'warn' : ''}">Chance de chuva: ${x.chuva}%</div>`, `${x.max}° / ${x.min}°`)).join('') : vazio('Atualiza quando houver internet.')) + `<div class="acts">${bt('Trocar cidade', escolherCidade)}</div>`);
}
function webCaixa() {
  const q = db.cfg.webEm;
  return caixa('Dados da internet', vazio(q ? 'Última atualização completa: ' + new Date(q).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : 'Ainda não atualizado.') + (db.cfg.webFalhas?.length ? `<p class="small warn">Não respondeu na última vez: ${esc(db.cfg.webFalhas.join(', '))}.</p>` : '') + `<div class="acts">${bt('Atualizar agora', () => atualizarWeb(true), 'pri')}</div>`);
}
function ligarWeb() {
  addEventListener('online', () => atualizarWeb());
  setInterval(() => atualizarWeb(), 36e5);
}
