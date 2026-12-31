/* ---------- treino, dieta e metas dos outros apps ---------- */
/* O Evolua e o Prato deixam um resumo neste aparelho (mesmo endereço). O Ritmo guarda uma cópia
   em cfg, que vai junto na sincronização e no backup. As metas do Rumo são lidas com a senha. */
const APPS = { treino: 'https://rafael-faria2127.github.io/evolua/', dieta: 'https://rafael-faria2127.github.io/prato/', rumo: 'https://rafael-faria2127.github.io/rumo/' };
const nn = v => Number.isFinite(+v) ? Math.round(+v) : 0;
const lista_ = v => Array.isArray(v) ? v : [];
const semT = o => { const { t, ...r } = o || {}; return JSON.stringify(r); };
function puxarApps() {
  let mudou = false;
  ['treino', 'dieta'].forEach(n => {
    const novo = ler('resumo-' + n), velho = db.cfg['res_' + n];
    if (!novo || typeof novo !== 'object' || (velho && (velho.t > novo.t || semT(velho) === semT(novo)))) return;
    db.cfg['res_' + n] = novo; mudou = true;
  });
  if (mudou) commit();
}

/* ---------- metas do Rumo ---------- */
function progressoRumo(m) {
  const c = x => Math.max(0, Math.min(1, x || 0));
  if (m.tipo === 'habito') { const ini = addDias(hoje(), -((dow(hoje()) + 6) % 7)); return c(lista_(m.dias).filter(d => d >= ini && d <= addDias(ini, 6)).length / (m.vezes || 1)); }
  if (m.tipo === 'dinheiro' || m.tipo === 'numero') {
    const v = [...lista_(m.lancs)].sort((a, b) => a.data.localeCompare(b.data) || a.id.localeCompare(b.id)).reduce((s, l) => l.saldo ? l.v : s + l.v, m.inicio || 0);
    const bens = (m.comBens ?? /\btotal\b/i.test(m.titulo || '')) ? lista_(m.bens).reduce((s, b) => s + b.valor - (b.divida || 0), 0) : 0;
    return c((v + bens) / m.alvo);
  }
  const p = lista_(m.passos); return p.length ? p.filter(x => x.ok).length / p.length : 0;
}
async function lerRumo(senha) {
  const o = ler('rumo'); if (!o?.enc || !SEGURO) return false;
  /* o Rumo usa 600 mil voltas na chave (o Ritmo usa 310 mil) */
  const base_ = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveKey']);
  const chave = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: unb64(o.salt), iterations: 600000 }, base_, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  const d = await abrir(o, chave);
  const metas = lista_(d.metas).filter(m => !m.feita).map(m => ({ titulo: String(m.titulo || ''), area: String(m.area || ''), pct: nn(progressoRumo(m) * 100), prazo: m.prazo || '' }));
  if (locked) return false;
  if (semT(db.cfg.res_rumo) !== semT({ metas })) { db.cfg.res_rumo = { t: Date.now(), metas }; commit(); }
  return true;
}
function trazerRumo() {
  if (!ler('rumo')) return alert('Não achei o Rumo neste aparelho e navegador. Abra o Rumo aqui uma vez e volte.');
  form('Metas do Rumo', [{ k: 'p', t: 'Senha do Rumo (não fica guardada)', tipo: 'password', req: true }], {}, v => { lerRumo(v.p).then(ok => ok ? toast('Metas atualizadas') : alert('Não consegui ler o Rumo.'), () => alert('Senha do Rumo incorreta.')); });
}
/* roda ao entrar e ao voltar para o app */
function sincronizarApps() { if (locked) return; puxarApps(); if (secret) lerRumo(secret).catch(() => { }); }
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(sincronizarApps, 400); });

/* ---------- janelas de detalhe ---------- */
function detalhe(titulo, corpo) {
  const d = $('#dlg'); d.innerHTML = `<h2>${titulo}</h2>${corpo}<div class="acts"><button type="button" class="pri" id="okb">Fechar</button></div>`;
  d.querySelector('#okb').onclick = () => d.close(); d.showModal();
}
const abreApp = (n, rot) => `<div class="acts"><a class="botao" href="${APPS[n]}" target="_blank" rel="noopener">${rot}</a></div>`;
const atualizado = r => r?.t ? `<p class="small">Atualizado em ${new Date(r.t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}.</p>` : '';

/* ---------- treino ---------- */
function treinoHoje(d) {
  const r = db.cfg.res_treino, bloco = linhaDoDia(d).find(x => x.tipo === 'treino' || /treino|corrida/i.test(x.titulo));
  const feito = lista_(r?.treinos) && lista_(r?.hist).find(h => h.d === d);
  return { r, bloco, feito, prox: lista_(r?.treinos)[0] };
}
function cartaoTreino(d) {
  const { r, bloco, feito, prox } = treinoHoje(d);
  if (!r) return `<div class="bloco"><b>Treino</b><p class="small">${bloco ? esc(bloco.titulo) + ' às ' + esc(bloco.hora) + '. ' : ''}Abra o Evolua neste aparelho uma vez para o treino aparecer aqui.</p>${abreApp('treino', 'Abrir Evolua')}</div>`;
  const nome = feito ? esc(feito.nome || 'Treino') : prox ? esc(prox.nome) : 'Sem treino no plano';
  const estado = feito ? '<span class="tag ok">feito hoje</span>' : bloco ? `<span class="tag">${esc(bloco.hora)}</span>` : db.rotina.length ? '<span class="tag">descanso</span>' : '';
  const sub = feito ? 'Registrado no Evolua.' : `${bloco || !db.rotina.length ? '' : 'Próximo: '}${lista_(prox?.ex).length} exercícios · ${nn(r.min)} min`;
  return bt(`<span class="t"><span class="small">Treino</span><br><b>${nome}</b><br><span class="small">${sub}</span></span><span class="r">${estado}</span>`, () => detalhe('Treinos', lista_(r.treinos).map((t, i) => `<h3>${i ? '' : 'Próximo: '}${esc(t.nome)}</h3><ul>${lista_(t.ex).map(e => `<li>${esc(e)}</li>`).join('')}</ul>`).join('') + atualizado(r) + abreApp('treino', 'Abrir Evolua')), 'row');
}

/* ---------- dieta ---------- */
const MACROS = [['p', 'Proteína'], ['c', 'Carboidrato'], ['g', 'Gordura']];
function cartaoDieta(d) {
  const r = db.cfg.res_dieta, plano = lista_(r?.semana)[(dow(d) + 6) % 7], comido = r?.dias?.[d], dia_ = comido || plano;
  if (!dia_) return `<div class="bloco"><b>Dieta</b><p class="small">Abra o Prato neste aparelho uma vez para as calorias aparecerem aqui.</p>${abreApp('dieta', 'Abrir Prato')}</div>`;
  const alvo = Array.isArray(r.alvo) ? { k: r.alvo[0], p: r.alvo[1], c: r.alvo[2], g: r.alvo[3] } : null;
  const barra = (v, a) => a ? `<div class="bar"><i style="width:${Math.min(100, v / a * 100)}%"></i></div>` : '';
  const macros = `<div class="macros">${MACROS.map(([k, n]) => `<div><span class="small">${n}</span><b>${nn(dia_[k])} g</b>${alvo ? `<span class="small">meta ${nn(alvo[k])} g</span>` : ''}${barra(dia_[k], alvo?.[k])}</div>`).join('')}</div>`;
  const ver = () => detalhe(comido ? 'O que comi hoje' : 'Cardápio de hoje', lista_(dia_.ref).map(x => linha(`${esc(x.nome)}<div class="small">${esc(x.hora)} · P ${nn(x.p)} g · C ${nn(x.c)} g · G ${nn(x.g)} g</div>`, nn(x.k) + ' kcal')).join('') + atualizado(r) + abreApp('dieta', 'Abrir Prato'));
  return `<div class="bloco"><span class="small">Dieta · ${comido ? 'comido hoje' : 'cardápio de hoje' + (r.empresa && (dow(d) % 6) ? ', sem o almoço da empresa' : '')}</span><div class="kcal"><b>${dec(nn(dia_.k), 0)}</b> kcal${alvo ? ` <span class="small">de ${dec(nn(alvo.k), 0)} da meta</span>` : ''}</div>${barra(dia_.k, alvo?.k)}${macros}<div class="acts">${bt('Ver refeições', ver)}<a class="botao" href="${APPS.dieta}#registrar" target="_blank" rel="noopener">Registrar o que comi</a></div></div>`;
}
const corpoCaixa = d => caixa('Treino e dieta', cartaoTreino(d) + cartaoDieta(d));

/* ---------- metas ---------- */
function metasRumoCaixa() {
  const r = db.cfg.res_rumo, l = lista_(r?.metas);
  const ver = m => linha(`${esc(m.titulo)}<div class="small">${esc(m.area)}${m.prazo ? ' · até ' + esc(m.prazo.split('-').reverse().join('/')) : ''}</div><div class="bar"><i style="width:${nn(m.pct)}%"></i></div>`, nn(m.pct) + '%');
  return caixa('Metas do Rumo', (l.length ? l.slice(0, 4).map(ver).join('') + (l.length > 4 ? `<details><summary>Ver todas (${l.length})</summary>${l.slice(4).map(ver).join('')}</details>` : '') : vazio(r ? 'Nenhuma meta aberta no Rumo.' : 'Traga para cá as metas que você cadastrou no Rumo.')) + `<div class="acts">${bt(r ? 'Atualizar' : 'Trazer metas', trazerRumo, r ? '' : 'pri')}</div>`);
}

/* ---------- estudo: planejado x feito e meta da semana ---------- */
const idFeito = (d, x) => 'bl-' + d + '-' + x.id;
const feitoBloco = (d, x) => db.focos.some(f => f.id === idFeito(d, x));
function alternaFeito(d, x) {
  const id = idFeito(d, x);
  if (db.focos.some(f => f.id === id)) db.focos = db.focos.filter(f => f.id !== id);
  else { const [a, b] = intervalo(x); db.focos.push({ id, data: d, min: b - a, titulo: x.titulo }); toast('Estudo registrado'); }
  commit();
}
const semanaAtual = () => { const ini = addDias(hoje(), -((dow(hoje()) + 6) % 7)); return [...Array(7)].map((_, i) => addDias(ini, i)); };
const minFeitos = d => db.focos.filter(f => f.data === d).reduce((a, f) => a + (+f.min || 0), 0);
const minPlanejados = d => linhaDoDia(d).filter(x => x.uso === 'estudo' && x.hora).reduce((a, x) => { const [i, f] = intervalo(x); return a + f - i; }, 0);
const metaEstudo = () => (+db.cfg.metaEstudo || 10) * 60;
const anel = (pct, rotulo) => `<div class="anel" style="--p:${Math.min(100, pct)}" role="img" aria-label="${rotulo}"><b>${pct}%</b></div>`;
function semanaEstudoCaixa() {
  const s = semanaAtual(), feito = s.reduce((a, d) => a + minFeitos(d), 0), plan = s.reduce((a, d) => a + minPlanejados(d), 0), pct = Math.round(feito / metaEstudo() * 100);
  return caixa('Estudo nesta semana', `<div class="lado">${anel(pct, pct + '% da meta da semana')}<div><b>${duracao(feito) || '0 min'}</b> de ${duracao(metaEstudo())}<div class="small">Marcado na agenda: ${duracao(plan) || '0 min'}</div></div></div>`
    + grafico(s.map(d => [DIAS[dow(d)].slice(0, 3), minFeitos(d)]), n => n) + `<div class="acts">${bt('Mudar meta', () => form('Meta de estudo', [{ k: 'h', t: 'Horas por semana', tipo: 'number', req: true }], { h: metaEstudo() / 60 }, o => { db.cfg.metaEstudo = Math.max(1, Math.min(60, o.h || 10)); }))}</div>`);
}
/* para onde vão as 168 horas da semana */
function horasCaixa() {
  if (!db.rotina.length) return '';
  const tot = { Trabalho: 0, Faculdade: 0, Deslocamento: 0, Treino: 0, Estudo: 0, Sono: 0, 'Livre e outros': 0 };
  const noite = (() => { const a = emMin(db.cfg.acorda || '06:00'), b = emMin(db.cfg.dorme || '23:00'); return b > a ? 1440 - b + a : a - b; })();
  semanaAtual().forEach(d => {
    let usado = noite; tot.Sono += noite;
    linhaDoDia(d).filter(x => x.hora && x.uso !== 'livre').forEach(x => {
      const [a, b] = intervalo(x), m = b - a;
      const c = x.uso === 'estudo' ? 'Estudo' : x.tipo === 'desloc' || /ida |volta|van|moto/i.test(x.titulo) ? 'Deslocamento' : ehTrabalho(x) ? 'Trabalho' : x.tipo === 'treino' || /treino|corrida|academia/i.test(x.titulo) ? 'Treino' : ehAula(x) ? 'Faculdade' : '';
      if (c) { tot[c] += m; usado += m; }
    });
    tot['Livre e outros'] += Math.max(0, 1440 - usado);
  });
  return caixa('Para onde vai a semana', Object.entries(tot).filter(([, m]) => m).map(([n, m]) => `<div class="hora"><span>${n}</span><div class="bar"><i style="width:${m / Math.max(...Object.values(tot)) * 100}%"></i></div><b>${Math.round(m / 60)}h</b></div>`).join('') + vazio(`Sono estimado: ${duracao(noite)} por noite, pelos horários de acordar e dormir.`));
}

/* ---------- linha do tempo do dia ---------- */
function linhaTempo(l, d) {
  if (!l.length) return vazio('Dia livre.');
  const n = d === hoje() ? agora() : '';
  return `<div class="tl">${l.map(x => {
    const fim = x.fim && x.fim > x.hora ? x.fim : '', noAr = n && x.hora && x.hora <= n && fim > n, passou = n && x.hora && (fim || x.hora) <= n;
    const falta = noAr ? ` · faltam ${duracao(emMin(fim) - emMin(n))}` : '';
    const estudo = x.uso === 'estudo' && x.hora && d <= hoje(), ok = estudo && feitoBloco(d, x);
    return `<div class="item${noAr ? ' agora' : ''}${passou ? ' passou' : ''}${x.uso === 'estudo' ? ' estudo' : x.uso === 'livre' ? ' livre' : ''}"><span class="quando">${esc(x.hora || 'dia')}<small>${esc(fim)}</small></span>${bt(`<span class="t">${esc(x.titulo)}${noAr || x.local || ok ? `<div class="small">${noAr ? 'agora' + falta : ''}${x.local ? (noAr ? ' · ' : '') + esc(x.local) : ''}${ok ? (noAr || x.local ? ' · ' : '') + 'feito' : ''}</div>` : ''}</span>`, () => x.rot ? mudarBloco(x.id, d) : compromisso(db.compromissos.find(c => c.id === x.id)), 'row')}${estudo ? bt(ok ? '✓' : 'Fiz', () => alternaFeito(d, x), 'fiz' + (ok ? ' on' : '')) : ''}</div>`;
  }).join('')}</div>`;
}
