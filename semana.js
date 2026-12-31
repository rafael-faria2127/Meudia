/* ---------- semana de estudo: acha o tempo livre e diz o que cabe nele ---------- */
const emMin = h => +h.slice(0, 2) * 60 + +h.slice(3, 5);
const emHora = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const duracao = m => m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}` : `${m} min`;
const intervalo = x => { const a = emMin(x.hora), b = x.fim && x.fim > x.hora ? emMin(x.fim) : Math.min(1439, a + 60); return [a, b]; };
/* tira de [a,b] os pedaços ocupados */
const sobra = (a, b, ocupados) => ocupados.reduce((l, [c, d]) => l.flatMap(([x, y]) => d <= x || c >= y ? [[x, y]] : [[x, c], [d, y]].filter(([i, f]) => f > i)), [[a, b]]);

function janelas(d, desde = 0) {
  if (!db.rotina.length) return [];
  const itens = linhaDoDia(d).filter(x => x.hora);
  const ocupado = itens.filter(x => x.uso !== 'livre').map(intervalo);
  const l = [];
  itens.filter(x => x.uso === 'livre').forEach(x => sobra(...intervalo(x), ocupado).forEach(([a, b]) => l.push({ a, b, nome: x.titulo, net: x.net !== 'nao', caderno: x.caderno !== 'nao' })));
  sobra(emMin(db.cfg.acorda || '06:00'), emMin(db.cfg.dorme || '23:00'), itens.map(intervalo)).forEach(([a, b]) => l.push({ a, b, nome: 'Tempo ocioso', net: true, caderno: true }));
  return l.map(j => ({ ...j, a0: j.a, a: Math.max(j.a, desde) })).map(j => ({ ...j, min: j.b - j.a, d })).filter(j => j.min >= 15 && !(j.nome === 'Tempo ocioso' && j.a >= 22 * 60)).sort((x, y) => x.a - y.a);
}
const nota_ = j => j.min * (j.caderno ? 1.5 : 1) * (j.net ? 1.1 : 1) * (j.a >= 22 * 60 ? .4 : 1);
const selo = j => j.a >= 22 * 60 ? ['leve', 'warn'] : j.min >= 40 && j.caderno ? ['ótimo', 'ok'] : j.min >= 20 ? ['bom', 'ok'] : ['rápido', ''];
function oQueFazer(j) {
  if (j.a >= 22 * 60) return 'Já é tarde: só uma revisão leve, para não tirar tempo do sono.';
  if (!j.net && !j.caderno) return 'Sem internet: questões no Aprova ou resumos salvos. Se ler em movimento der enjoo, use só áudio.';
  if (!j.net) return 'Sem internet: estude pelo caderno e pelo que já está salvo no celular.';
  if (!j.caderno) return 'Sem caderno: questões comentadas no Aprova ou uma videoaula curta.';
  return j.min >= 45 ? 'Aula nova com o caderno e, no fim, 10 questões.' : 'Revise o caderno e faça algumas questões.';
}
const condicao = j => `${j.net ? 'com' : 'sem'} internet · ${j.caderno ? 'com' : 'sem'} caderno`;
const agoraMin = () => emMin(agora());
const janelasDe = d => janelas(d, d === hoje() ? agoraMin() : 0);

function reservar(j, sempre) {
  const ini = sempre ? j.a0 : j.a, fim = Math.min(j.b, ini + 50);
  db.rotina.push({ id: uid(), titulo: 'Estudo', uso: 'estudo', net: j.net ? 'sim' : 'nao', caderno: j.caderno ? 'sim' : 'nao', dias: [dow(j.d)], hora: emHora(ini), fim: emHora(fim), de: j.d, ate: sempre ? '' : j.d });
  commit(); toast(`Estudo marcado: ${emHora(ini)}–${emHora(fim)}`);
}
/* ---------- feriados, recesso e dias fora do normal ---------- */
const ehAula = x => x.tipo === 'faculdade' || (/faculdade|itapira|\(van\)/i.test(x.titulo) && !/academia/i.test(x.titulo));
const ehTrabalho = x => x.tipo === 'trabalho' || /trabalho|almo[cç]o/i.test(x.titulo);
/* guardados em cfg para um aparelho com versão antiga não apagar na sincronização */
const periodos = () => Object.keys(db.cfg).filter(k => k.startsWith('rec_')).map(k => db.cfg[k]);
const periodo = (d, tipo) => periodos().find(r => r.tipo === tipo && r.de <= d && d <= (r.ate || r.de));
const feriadoEm = d => feriadoDe(d) || periodo(d, 'feriado')?.titulo || '';
const respostaDe = d => db.cfg['dia_' + d];
/* sem resposta: feriado e recesso já tiram a aula; o trabalho só sai se ele disser que não vai */
const temAula = d => { const r = respostaDe(d); return r?.aula ? r.aula === 'sim' : !feriadoEm(d) && !periodo(d, 'recesso'); };
function ajustaDia(d, l) {
  const r = respostaDe(d);
  if (!temAula(d)) l = l.filter(x => !(x.rot && ehAula(x)));
  else if (r?.aula === 'sim' && !l.some(x => x.rot && ehAula(x))) {
    /* sábado letivo ou reposição: copia o horário de aula de um dia normal */
    const vale = x => ehAula(x) && (!x.de || x.de <= d) && (!x.ate || x.ate >= d);
    const dia = [1, 2, 3, 4, 5].find(n => db.rotina.some(x => vale(x) && x.dias?.includes(n)));
    l = l.concat(db.rotina.filter(x => vale(x) && x.dias?.includes(dia)).map(x => ({ ...x, id: 'extra-aula-' + x.id, rot: true })));
  }
  if (r?.trab === 'nao') l = l.filter(x => !(x.rot && ehTrabalho(x)));
  if (r?.extra) l = l.concat({ id: 'extra-servico', titulo: r.extra === 'empresa' ? 'Extra na empresa' : 'Extra em outro lugar', hora: r.eIni, fim: r.eFim, tipo: 'trabalho', rot: true });
  return l;
}
/* o que precisa de confirmação naquele dia */
function duvida(d) {
  if (!db.rotina.length || respostaDe(d)) return '';
  const w = dow(d), f = feriadoEm(d);
  if (f && w) return `Feriado: ${f}. Vai trabalhar? Tem algum extra?`;
  if (periodo(d, 'recesso') && w > 0 && w < 6) return '';
  if (w === 6 && feriadoEm(addDias(d, -1))) return 'Sábado depois de feriado: tem aula? Tem serviço extra?';
  if (w === 0 || w === 6) return 'Fim de semana: tem serviço extra na empresa ou fora?';
  if ((w === 5 && feriadoEm(addDias(d, -1))) || (w === 1 && feriadoEm(addDias(d, 1)))) return 'Emenda de feriado: vai ter aula e trabalho?';
  return '';
}
function perguntar(d) {
  const r = respostaDe(d), w = dow(d);
  const sn = [['sim', 'Sim'], ['nao', 'Não']];
  form(br(d), [
    { k: 'trab', t: 'Vou trabalhar no horário normal?', tipo: 'select', op: sn },
    { k: 'aula', t: 'Vai ter aula?', tipo: 'select', op: sn },
    { k: 'extra', t: 'Serviço extra', tipo: 'select', op: [['', 'Não tenho'], ['empresa', 'Sim, na empresa'], ['fora', 'Sim, em outro lugar']] },
    { k: 'eIni', t: 'Extra começa', tipo: 'time' }, { k: 'eFim', t: 'Extra termina', tipo: 'time' }
  ], r || { trab: w && feriadoEm(d) ? 'nao' : 'sim', aula: db.rotina.some(x => ehAula(x) && x.dias?.includes(w)) && temAula(d) ? 'sim' : 'nao', extra: '' }, o => {
    if (o.extra && !(o.eIni && o.eFim > o.eIni)) { alert('Informe o começo e o fim do serviço extra.'); return false; }
    db.cfg['dia_' + d] = o;
  }, r ? () => { delete db.cfg['dia_' + d]; } : undefined);
}
function confirmarCaixa() {
  const l = [...Array(8)].map((_, i) => addDias(hoje(), i)).map(d => [d, duvida(d)]).filter(x => x[1]).slice(0, 3);
  return l.length ? caixa('Preciso confirmar com você', l.map(([d, t]) => linha(`${d === hoje() ? '<span class="tag warn">hoje</span> ' : ''}${br(d)}<div class="small">${esc(t)}</div>`, 'Responder', () => perguntar(d))).join('')) : '';
}
function periodoForm(p) {
  form(p ? 'Editar período' : 'Recesso ou feriado', [
    { k: 'titulo', t: 'Nome', req: true }, { k: 'tipo', t: 'É', tipo: 'select', op: [['recesso', 'Recesso ou férias (sem aula)'], ['feriado', 'Feriado local ou remanejado']] },
    { k: 'de', t: 'Começa', tipo: 'date', req: true }, { k: 'ate', t: 'Termina (vazio = um dia)', tipo: 'date' }
  ], p || { tipo: 'recesso', de: hoje() }, o => {
    if (o.ate && o.ate < o.de) [o.de, o.ate] = [o.ate, o.de];
    const id = p?.id || uid(); db.cfg['rec_' + id] = { ...o, id };
  }, p ? () => { delete db.cfg['rec_' + p.id]; } : undefined);
}
const periodosCaixa = () => caixa('Recessos e feriados do calendário', (periodos().filter(r => (r.ate || r.de) >= hoje()).sort((a, b) => a.de.localeCompare(b.de)).map(r => linha(`${esc(r.titulo)}<div class="small">${br(r.de)}${r.ate && r.ate !== r.de ? ' a ' + br(r.ate) : ''} · ${r.tipo === 'feriado' ? 'feriado' : 'sem aula'}</div>`, ic('editar'), () => periodoForm(r))).join('') || vazio('Cadastre recessos, férias e feriados do calendário acadêmico.')) + `<div class="acts">${bt('+ Período', () => periodoForm(), 'pri')}${bt('Este dia é diferente', () => perguntar(dia))}</div>`);

/* muda um bloco só naquele dia, sem mexer no resto da semana */
function soNoDia(id, d) {
  const r = db.rotina.find(x => x.id === id), e = r.exc?.[d] || {};
  form(`${r.titulo}: só ${br(d)}`, [{ k: 'off', t: 'Não vai ter neste dia', tipo: 'check' }, { k: 'hora', t: 'Começa', tipo: 'time', req: true }, { k: 'fim', t: 'Termina', tipo: 'time' }], { off: e.off, hora: e.hora || r.hora, fim: e.fim ?? r.fim }, o => {
    if (!o.off && o.fim && o.fim <= o.hora) { alert('O fim precisa ser depois do começo.'); return false; }
    r.exc = { ...r.exc, [d]: o.off ? { off: 1 } : { hora: o.hora, fim: o.fim } };
  });
}
function mudarBloco(id, d) {
  if (id.startsWith('extra-')) return perguntar(d);
  const r = db.rotina.find(x => x.id === id), dl = $('#dlg'); if (!r) return;
  const mudado = r.exc?.[d];
  dl.innerHTML = `<h2>${esc(r.titulo)}</h2><p class="small">O que você quer mudar?</p><div class="acts"><button type="button" class="pri" data-d>Só ${br(d)}</button><button type="button" data-s>Toda semana</button></div>${mudado ? '<div class="acts"><button type="button" data-v>Voltar ao normal neste dia</button></div>' : ''}<div class="acts"><button type="button" data-x>Fechar</button></div>`;
  dl.querySelector('[data-d]').onclick = () => { dl.close(); soNoDia(id, d); };
  dl.querySelector('[data-s]').onclick = () => { dl.close(); rotina(r); };
  dl.querySelector('[data-x]').onclick = () => dl.close();
  const v = dl.querySelector('[data-v]'); if (v) v.onclick = () => { dl.close(); delete r.exc[d]; commit(); };
  dl.showModal();
}

/* preenche a semana de uma vez; o que foi criado aqui é substituído na próxima */
function montarSemana() {
  form('Montar minha semana', [
    { k: 'dias', t: 'Dias de trabalho e faculdade', tipo: 'days' },
    { k: 'ti', t: 'Entro no trabalho', tipo: 'time', req: true }, { k: 'tf', t: 'Saio do trabalho', tipo: 'time', req: true },
    { k: 'idt', t: 'Minutos de casa até o trabalho', tipo: 'number' },
    { k: 'al', t: 'Começo do almoço', tipo: 'time' }, { k: 'alm', t: 'Minutos livres no almoço', tipo: 'number' },
    { k: 'gd', t: 'Dias de academia depois do trabalho', tipo: 'days' }, { k: 'gi', t: 'Minutos do trabalho até a academia', tipo: 'number' }, { k: 'gt', t: 'Minutos de treino (com esteira)', tipo: 'number' }, { k: 'gv', t: 'Minutos da academia até em casa', tipo: 'number' }, { k: 'bn', t: 'Minutos de banho e lanche depois', tipo: 'number' },
    { k: 'vi', t: 'Saio para a faculdade', tipo: 'time' }, { k: 'vim', t: 'Minutos de ida', tipo: 'number' },
    { k: 'ch', t: 'Chego em casa', tipo: 'time' }, { k: 'vvm', t: 'Minutos de volta', tipo: 'number' },
    { k: 'off', t: 'No trajeto fico sem internet', tipo: 'check' },
    { k: 'acorda', t: 'Acordo', tipo: 'time', req: true }, { k: 'dorme', t: 'Vou dormir (até 23:59)', tipo: 'time', req: true },
    ...(db.rotina.some(x => !x.gerado) ? [{ k: 'troca', t: 'Apagar a rotina que já existe (evita horário repetido)', tipo: 'check' }] : [])
  ], { dias: [1, 2, 3, 4, 5], gd: [], off: true, acorda: db.cfg.acorda || '06:00', dorme: db.cfg.dorme || '23:00', ...db.cfg.semanaForm }, o => {
    if (!o.dias.length) { alert('Marque pelo menos um dia.'); return false; }
    if (o.tf <= o.ti || o.dorme <= o.acorda) { alert('Confira os horários: o fim precisa ser depois do começo.'); return false; }
    const vv = o.ch ? emMin(o.ch) - (+o.vvm || 0) : 0, vd = o.vi ? emMin(o.vi) + (+o.vim || 0) : 0;
    if (o.vi && o.ch && vv < vd) { alert('A chegada em casa precisa ser depois da ida, no mesmo dia. Se chega depois da meia-noite, use 23:59.'); return false; }
    const novos = [], por = (titulo, a, b, extra, dias = o.dias) => { if (b > a && dias.length) novos.push({ id: uid(), titulo, dias, hora: emHora(a), fim: emHora(Math.min(1439, b)), gerado: true, ...extra }); };
    const net = o.off ? 'nao' : 'sim', livre = { uso: 'livre', caderno: 'nao' };
    const T = { tipo: 'trabalho' }, D = { tipo: 'desloc' }, G = { tipo: 'treino' };
    const ti = emMin(o.ti), tf = emMin(o.tf), al = o.al ? emMin(o.al) : 0, alm = +o.alm || 0;
    if (al > ti && al < tf && alm) { por('Trabalho', ti, al, T); por('Almoço (tempo livre)', al, Math.min(tf, al + alm), { ...livre, net: 'sim' }); por('Trabalho', al + alm, tf, T); } else por('Trabalho', ti, tf, T);
    const idt = +o.idt || 0; if (idt) por('Ida para o trabalho', ti - idt, ti, D);
    const gi = +o.gi || 0, gt = +o.gt || 0, gv = +o.gv || 0, bn = +o.bn || 0;
    if (gt) { let m = tf; [['Moto até a academia', gi, D], ['Treino', gt, G], ['Volta da academia', gv, D], ['Banho e lanche', bn, {}]].forEach(([n, q, e]) => { por(n, m, m + q, e, o.gd); m += q; }); if (o.vi && m > emMin(o.vi)) alert(`Atenção: com o treino você termina às ${emHora(Math.min(1439, m))}, depois da saída para a faculdade (${o.vi}). Reduza o treino ou mude o horário.`); }
    const vi = o.vi ? emMin(o.vi) : 0, ch = o.ch ? emMin(o.ch) : 0, ida = vi ? +o.vim || 0 : 0, volta = ch ? +o.vvm || 0 : 0;
    if (ida) por('Ida para a faculdade', vi, vi + ida, { ...livre, net, ...D });
    if (vi && ch) por('Faculdade', vi + ida, ch - volta, { tipo: 'faculdade' });
    if (volta) por('Volta da faculdade', ch - volta, ch, { ...livre, net, ...D });
    /* mantém o que foi mudado em um dia só */
    novos.forEach(n => { const v = db.rotina.find(r => r.gerado && r.titulo === n.titulo && r.hora === n.hora); if (v) { n.id = v.id; if (v.exc) n.exc = v.exc; } });
    db.rotina = [...(o.troca ? [] : db.rotina.filter(r => !r.gerado)), ...novos];
    db.cfg.acorda = o.acorda; db.cfg.dorme = o.dorme; db.cfg.semanaForm = o;
  });
}

const cartaoJanela = j => { const [s, c] = selo(j); return `<div class="janela"><div><b>${emHora(j.a)}–${emHora(j.b)}</b> <span class="tag ${c}">${s}</span><div class="small">${esc(j.nome)} · ${duracao(j.min)} · ${condicao(j)}</div><p>${oQueFazer(j)}</p></div><div class="acts">${bt(j.d === hoje() ? 'Marcar hoje' : 'Marcar neste dia', () => reservar(j, false), 'pri')}${bt('Toda semana', () => reservar(j, true))}</div></div>`; };
function melhorHora() {
  const l = janelasDe(hoje()), m = [...l].sort((a, b) => nota_(b) - nota_(a))[0];
  if (!db.rotina.length) return `<div class="hero">Minha semana<big>Monte sua semana</big><div class="small">Informe seus horários e o app mostra quando dá para estudar.</div></div><div class="acts" style="margin-bottom:12px">${bt('Montar minha semana', montarSemana, 'pri')}</div>`;
  if (!m) return '<div class="hero">Hoje<big>Sem janela livre</big><div class="small">Veja outro dia abaixo ou descanse.</div></div>';
  return `<div class="hero">Melhor hora para estudar hoje<big>${emHora(m.a)} · ${duracao(m.min)}</big><div class="small">${esc(m.nome)}, ${condicao(m)}. ${oQueFazer(m)}</div></div>`;
}
/* aviso para baixar material antes de um período sem internet */
const avisoSemRede = () => { const j = janelasDe(hoje()).find(x => !x.net && x.a > agoraMin()); return j ? `<p class="small warn">Às ${emHora(j.a)} você fica sem internet: antes disso, abra o Aprova e salve o que for usar.</p>` : ''; };
const estudoHoje = () => { if (!db.rotina.length) return ''; const l = janelasDe(hoje()); return caixa('Tempo para estudar', (l.length ? l.slice(0, 3).map(j => linha(`${emHora(j.a)}–${emHora(j.b)} · ${duracao(j.min)}<div class="small">${esc(j.nome)} · ${condicao(j)}</div>`, selo(j)[0])).join('') : vazio('Nenhuma janela livre no resto do dia.')) + avisoSemRede() + `<div class="acts">${bt('Ver minha semana', () => ir('foco'))}</div>`); };

/* a conta do dia: para onde vai o tempo e se sobra o bastante */
function contaDoDia(d) {
  if (!db.rotina.length) return '';
  const l = linhaDoDia(d).filter(x => x.hora), soma = t => l.filter(x => x.tipo === t).reduce((a, x) => { const [i, f] = intervalo(x); return a + f - i; }, 0);
  const sono = 1440 - (emMin(db.cfg.dorme || '23:00') - emMin(db.cfg.acorda || '06:00'));
  const estudo = janelas(d).reduce((a, j) => a + j.min, 0);
  const choque = l.filter(x => x.tipo === 'treino').some(t => l.some(o => o !== t && o.uso !== 'livre' && o.uso !== 'estudo' && intervalo(o)[0] < intervalo(t)[1] && intervalo(t)[0] < intervalo(o)[1]));
  const li = (n, m) => m ? linha(n, duracao(m)) : '';
  return caixa('A conta do dia', li('Trabalho', soma('trabalho')) + li('Deslocamentos', soma('desloc')) + li('Treino', soma('treino')) + li('Faculdade', soma('faculdade')) + li('Sono possível', sono) + li('Janelas que sobram', estudo)
    + (soma('treino') ? `<p class="small ${choque ? 'warn' : ''}">${choque ? 'O treino bate com outro compromisso: não dá tempo neste dia.' : 'O treino cabe neste dia.'}</p>` : '')
    + (sono < 420 ? `<p class="small warn">Sono abaixo de 7h (faltam ${duracao(420 - sono)}). Evite estudar tarde e aproveite os trajetos para descansar quando precisar.</p>` : ''));
}

let diaSem = hoje();
function vSemana() {
  if (diaSem < hoje()) diaSem = hoje();
  const prox = [...Array(7)].map((_, i) => addDias(hoje(), i));
  const planejado = d => linhaDoDia(d).filter(x => x.uso === 'estudo' && x.hora).reduce((a, x) => { const [i, f] = intervalo(x); return a + f - i; }, 0);
  const plan = prox.reduce((a, d) => a + planejado(d), 0), livre = prox.reduce((a, d) => a + janelasDe(d).reduce((s, j) => s + j.min, 0), 0);
  const blocos = linhaDoDia(diaSem).filter(x => x.rot), jan = janelasDe(diaSem);
  return confirmarCaixa() + caixa('Próximos 7 dias', `<div class="chips">${prox.map(d => bt(`${d === hoje() ? 'Hoje' : DIAS[dow(d)].slice(0, 3)} ${d.slice(8)}`, () => { diaSem = d; render(); }, d === diaSem ? 'on' : '')).join('')}</div>` + linha('Estudo marcado', plan ? duracao(plan) : 'nada ainda') + linha('Tempo livre que ainda dá para usar', db.rotina.length ? duracao(livre) : '—'))
    + contaDoDia(diaSem)
    + caixa(`Quando dá para estudar · ${diaSem === hoje() ? 'hoje' : DIAS[dow(diaSem)].toLowerCase()}`, jan.length ? jan.map(cartaoJanela).join('') : vazio(db.rotina.length ? 'Nenhuma janela livre neste dia.' : 'Monte sua semana para ver as janelas.'))
    + caixa('Agenda do dia', (blocos.length ? blocos.map(x => linha(`${x.uso === 'estudo' ? '<span class="tag ok">estudo</span> ' : ''}${esc(x.titulo)}<div class="small">${x.hora}${x.fim ? '–' + x.fim : ''}${x.mudou ? ' · mudado neste dia' : ''}</div>`, ic('editar'), () => mudarBloco(x.id, diaSem))).join('') : vazio('Nenhum bloco neste dia.'))
      + db.rotina.filter(r => valeRot(r, diaSem) && r.exc?.[diaSem]?.off).map(r => linha(`<s>${esc(r.titulo)}</s><div class="small">cancelado neste dia</div>`, 'desfazer', () => { delete r.exc[diaSem]; commit(); })).join('')
      + `<div class="acts">${bt('+ Bloco', () => rotina(), 'pri')}${bt('Montar minha semana', montarSemana)}</div><div class="acts">${bt('Este dia é diferente', () => perguntar(diaSem))}</div>`);
}
