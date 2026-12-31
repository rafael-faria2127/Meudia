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
const ehAula = x => x.uso === 'estudo' ? false : x.tipo === 'faculdade' || (/faculdade|itapira|\(van\)/i.test(x.titulo) && !/academia/i.test(x.titulo));
const ehTrabalho = x => x.uso === 'estudo' ? false : x.tipo === 'trabalho' || /trabalho|almo[cç]o/i.test(x.titulo);
/* Calendário Acadêmico 2027 da Fatec Itapira (aprovado em 08/12/2026) */
const LETIVO = [['2027-02-15', '2027-06-23'], ['2027-08-02', '2027-12-13']];
const SEM_AULA = { '03-26': 'Paixão de Cristo', '03-27': 'Emenda da Paixão de Cristo', '04-21': 'Tiradentes', '05-01': 'Dia do Trabalho', '05-13': 'Festa de São Benedito (Itapira)', '05-27': 'Corpus Christi', '05-28': 'Emenda de Corpus Christi', '05-29': 'Emenda de Corpus Christi', '09-06': 'Emenda da Independência', '09-07': 'Independência', '09-08': 'Padroeira de Itapira', '10-11': 'Emenda de Nossa Senhora Aparecida', '10-12': 'Nossa Senhora Aparecida', '10-15': 'Dia do Professor', '11-01': 'Emenda de Finados', '11-02': 'Finados', '11-15': 'Proclamação da República', '11-20': 'Consciência Negra' };
/* sábados que repõem outro dia da semana (1 = segunda) */
const REPOSICAO = { '02-20': 5, '02-27': 4, '03-06': 1, '03-13': 2, '03-20': 3, '04-03': 4, '04-10': 5, '04-24': 3, '05-08': 4, '05-15': 5, '06-05': 4, '06-12': 5, '08-21': 1, '08-28': 2, '09-04': 3, '09-11': 4, '09-18': 5, '10-02': 1, '10-09': 2, '10-16': 3, '10-23': 5, '11-06': 1, '11-13': 2, '11-27': 1, '12-04': 2 };
const semAulaFatec = d => d.startsWith('2027') ? SEM_AULA[d.slice(5)] || '' : '';
const emFerias = d => d >= '2026-12-09' && d <= '2027-12-31' && !LETIVO.some(([a, b]) => d >= a && d <= b);
const letivo = d => d.startsWith('2027') && !emFerias(d) && !semAulaFatec(d);
const calendarioFatec = () => { const h = hoje(), t = LETIVO.find(([, b]) => b >= h), prox = [...Array(370)].map((_, i) => addDias(h, i)).filter(d => semAulaFatec(d) && !emFerias(d)).slice(0, 4); return caixa('Calendário Fatec 2027', (t ? linha(t[0] > h ? 'Aulas começam' : 'Aulas terminam', br(t[0] > h ? t[0] : t[1])) : '') + prox.map(d => linha(`${esc(semAulaFatec(d))}<div class="small">${br(d)}</div>`, 'sem aula')).join('')); };

/* avaliações, apresentações e prazos de veterano: entram uma vez na contagem regressiva; se apagar, não voltam */
const PRAZOS = [['01-11', 'Rematrícula de veteranos (até 17/01)'], ['02-22', 'Prazo: aproveitamento de estudos e acomodação de horário'], ['03-25', 'Prazo: aproveitamento de conhecimentos e experiências'], ['04-17', 'Prazo: desistir de disciplina'], ['05-10', 'Prazo: trancar matrícula'], ['05-20', 'Semana avaliativa (até 26/05)'], ['05-21', 'Prazo: entregar Projeto Interdisciplinar, estágio, AACC e TG'], ['05-31', 'Apresentação dos Projetos Interdisciplinares (até 05/06)'], ['06-17', 'Pedir revisão de média (até 19/06)'], ['06-25', 'Inscrição no exame final (até 26/06)'], ['06-29', 'Exames finais (até 05/07)'], ['07-12', 'Rematrícula de veteranos (até 18/07)'], ['08-09', 'Prazo: aproveitamento de estudos e acomodação de horário'], ['09-24', 'Prazo: aproveitamento de conhecimentos e experiências'], ['10-04', 'Prazo: desistir de disciplina'], ['10-26', 'Prazo: trancar matrícula'], ['11-05', 'Prazo: entregar Projeto Interdisciplinar, estágio, AACC e TG'], ['11-22', 'Semana avaliativa (até 27/11)'], ['11-29', 'Apresentação dos Projetos Interdisciplinares (até 04/12)'], ['12-07', 'Pedir revisão de média (até 09/12)'], ['12-15', 'Inscrição no exame final'], ['12-17', 'Exames finais (até 23/12)']];
function prazosFatec() {
  if (db.cfg.fatec2027) return;
  PRAZOS.forEach(([d, t]) => { const id = 'fatec-2027-' + d; if (!db.datas.some(x => x.id === id)) db.datas.push({ id, titulo: 'Fatec: ' + t, data: '2027-' + d }); });
  db.cfg.fatec2027 = 1; commit();
}

/* guardados em cfg para um aparelho com versão antiga não apagar na sincronização */
const periodos = () => Object.keys(db.cfg).filter(k => k.startsWith('rec_')).map(k => db.cfg[k]);
const periodo = (d, tipo) => periodos().find(r => r.tipo === tipo && r.de <= d && d <= (r.ate || r.de));
const feriadoEm = d => feriadoDe(d) || periodo(d, 'feriado')?.titulo || '';
const respostaDe = d => db.cfg['dia_' + d];
/* sem resposta: feriado e recesso já tiram a aula; o trabalho só sai se ele disser que não vai */
const temAula = d => { const r = respostaDe(d); return r?.aula ? r.aula === 'sim' : !feriadoEm(d) && !periodo(d, 'recesso') && !emFerias(d) && !semAulaFatec(d); };
function ajustaDia(d, l) {
  const r = respostaDe(d);
  if (!temAula(d)) l = l.filter(x => !(x.rot && ehAula(x)));
  else if (r?.aula === 'sim' && !l.some(x => x.rot && ehAula(x))) {
    /* sábado letivo ou reposição: copia o horário de aula de um dia normal */
    const vale = x => ehAula(x) && (!x.de || x.de <= d) && (!x.ate || x.ate >= d);
    const dia = [1, 2, 3, 4, 5].find(n => db.rotina.some(x => vale(x) && x.dias?.includes(n)));
    l = l.concat(db.rotina.filter(x => vale(x) && x.dias?.includes(dia)).map(x => ({ ...x, id: 'extra-aula-' + x.id, rot: true })));
  }
  /* aula em horário diferente (sábado de reposição, por exemplo) */
  if (r?.aula === 'sim' && r.aIni && r.aFim > r.aIni) l = l.filter(x => !(x.rot && ehAula(x))).concat({ id: 'extra-aula', titulo: 'Faculdade', hora: r.aIni, fim: r.aFim, tipo: 'faculdade', rot: true });
  if (r?.trab === 'nao') l = l.filter(x => !(x.rot && ehTrabalho(x)));
  if (r?.extra) l = l.concat({ id: 'extra-servico', titulo: r.extra === 'empresa' ? 'Extra na empresa' : 'Extra em outro lugar', hora: r.eIni, fim: r.eFim, tipo: 'trabalho', rot: true });
  return l;
}
/* o que precisa de confirmação naquele dia */
function duvida(d) {
  if (!db.rotina.length || respostaDe(d)) return '';
  const w = dow(d), f = feriadoEm(d);
  if (f && w) return `Feriado: ${f}. Vai trabalhar? Tem algum extra?`;
  if ((periodo(d, 'recesso') || emFerias(d)) && w > 0 && w < 6) return '';
  if (w === 6 && feriadoEm(addDias(d, -1))) return 'Sábado depois de feriado: tem aula? Tem serviço extra?';
  if (w === 6 && letivo(d)) { const n = REPOSICAO[d.slice(5)]; return `Sábado letivo na Fatec${n ? ` (reposição de ${DIAS[n].toLowerCase()})` : ''}: você tem aula? Tem serviço extra?`; }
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
    { k: 'aIni', t: 'Aula começa (vazio = horário normal)', tipo: 'time' }, { k: 'aFim', t: 'Aula termina', tipo: 'time' },
    { k: 'extra', t: 'Serviço extra', tipo: 'select', op: [['', 'Não tenho'], ['empresa', 'Sim, na empresa'], ['fora', 'Sim, em outro lugar']] },
    { k: 'eIni', t: 'Extra começa', tipo: 'time' }, { k: 'eFim', t: 'Extra termina', tipo: 'time' }
  ], r || { trab: w && feriadoEm(d) ? 'nao' : 'sim', aula: (db.rotina.some(x => ehAula(x) && x.dias?.includes(w)) || (w === 6 && letivo(d))) && temAula(d) ? 'sim' : 'nao', extra: '' }, o => {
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
const avisoSemRede = () => { const j = janelasDe(hoje()).find(x => !x.net && x.a > agoraMin()); return j ? `<p class="small warn wide">Às ${emHora(j.a)} você fica sem internet: antes disso, abra o Aprova e salve o que for usar.</p>` : ''; };
const estudoHoje = () => { if (!db.rotina.length) return ''; const l = janelasDe(hoje()); return caixa('Tempo para estudar', (l.length ? l.slice(0, 3).map(j => linha(`${emHora(j.a)}–${emHora(j.b)} · ${duracao(j.min)}<div class="small">${esc(j.nome)} · ${condicao(j)}</div>`, selo(j)[0])).join('') : vazio('Nenhuma janela livre no resto do dia.')) + avisoSemRede() + `<div class="acts">${bt('Ver minha semana', () => ir('foco'))}</div>`); };

/* ---------- plano sugerido: o que fazer em cada janela ---------- */
const prioridades = () => Object.keys(db.cfg).filter(k => k.startsWith('pri_')).map(k => db.cfg[k]);
const fase = d => emFerias(d) ? 'ferias' : 'aulas';
/* distribui as prioridades pelos próximos 7 dias, sem passar do teto do dia nem das vezes por semana */
function planoSemana() {
  const dias7 = [...Array(7)].map((_, i) => addDias(hoje(), i)), plano = {}, pris = prioridades(), teto = +db.cfg.teto || 180;
  /* "vezes por semana" vale para quaisquer 7 dias seguidos, contando o que já foi marcado */
  const quantas = (t, d) => [...Array(7)].reduce((n, _, i) => { const x = addDias(d, -i); return n + linhaDoDia(x).filter(b => b.uso === 'estudo' && b.titulo === t).length + (plano[x] || []).filter(s => s.p.titulo === t).length; }, 0);
  dias7.forEach(d => {
    const feitos = linhaDoDia(d).filter(x => x.uso === 'estudo' && x.hora), hojeJa = new Set(feitos.map(x => x.titulo));
    let total = feitos.reduce((a, x) => { const [i, f] = intervalo(x); return a + f - i; }, 0);
    plano[d] = [];
    /* sábado e domingo não sugere nada antes das 8h: sobra para dormir */
    janelasDe(d).map(j => dow(d) % 6 ? j : { ...j, a: Math.max(j.a, 8 * 60) }).forEach(j => {
      let ini = j.a;
      while (total < teto) {
        const livre = Math.min(j.b, 22 * 60 + (j.a >= 22 * 60 ? 120 : 0)) - ini;
        const p = pris.filter(p => (!p.fase || p.fase === fase(d)) && (!p.de || p.de <= d) && (!p.ate || d <= p.ate)
          && (p.net !== 'sim' || j.net) && (p.caderno !== 'sim' || j.caderno) && livre >= 15
          && !hojeJa.has(p.titulo) && quantas(p.titulo, d) < (+p.vezes || 7) && (j.a < 22 * 60 || p.leve === 'sim'))
          .sort((a, b) => (+b.peso || 1) / (1 + quantas(b.titulo, d)) - (+a.peso || 1) / (1 + quantas(a.titulo, d)))[0];
        if (!p) break;
        const min = Math.min(Math.max(15, +p.min || 25), livre, teto - total);
        if (min < 15) break;
        plano[d].push({ ...j, a: ini, b: ini + min, min, p });
        hojeJa.add(p.titulo); total += min; ini += min + 10;
      }
    });
  });
  return plano;
}
function marcarSugestao(s) {
  db.rotina.push({ id: uid(), titulo: s.p.titulo, uso: 'estudo', net: s.net ? 'sim' : 'nao', caderno: s.caderno ? 'sim' : 'nao', dias: [dow(s.d)], hora: emHora(s.a), fim: emHora(s.b), de: s.d, ate: s.d });
}
function prioridadeForm(p) {
  form(p ? 'Editar prioridade' : 'Nova prioridade', [
    { k: 'titulo', t: 'O que fazer', req: true }, { k: 'dica', t: 'Como fazer (opcional)' },
    { k: 'min', t: 'Minutos de cada vez', tipo: 'number', req: true }, { k: 'vezes', t: 'Vezes por semana', tipo: 'number', req: true },
    { k: 'peso', t: 'Importância', tipo: 'select', op: [['3', 'Alta'], ['2', 'Média'], ['1', 'Baixa']] },
    { k: 'fase', t: 'Quando', tipo: 'select', op: [['', 'Sempre'], ['ferias', 'Só nas férias'], ['aulas', 'Só no período de aulas']] },
    { k: 'net', t: 'Precisa de internet', tipo: 'check' }, { k: 'caderno', t: 'Precisa de caderno ou computador', tipo: 'check' }, { k: 'leve', t: 'Pode ser depois das 22h', tipo: 'check' },
    { k: 'de', t: 'Começa em (opcional)', tipo: 'date' }, { k: 'ate', t: 'Vai até (opcional)', tipo: 'date' }
  ], p ? { ...p, net: p.net === 'sim', caderno: p.caderno === 'sim', leve: p.leve === 'sim' } : { min: 30, vezes: 3, peso: '2' }, o => {
    const id = p?.id || uid(), sn = v => v ? 'sim' : '';
    db.cfg['pri_' + id] = { ...o, id, net: sn(o.net), caderno: sn(o.caderno), leve: sn(o.leve) };
  }, p ? () => { delete db.cfg['pri_' + p.id]; } : undefined);
}
function planoCaixa(d) {
  if (!db.rotina.length) return '';
  const l = prioridades().length ? planoSemana()[d] || [] : null, f = emFerias(d);
  const titulo = `Meu plano ${d === hoje() ? 'de hoje' : 'do dia'} · ${f ? 'férias' : 'aulas'}`;
  if (!l) return caixa(titulo, vazio('Diga o que é importante para você e o app sugere o que fazer em cada janela livre.') + `<div class="acts">${bt('+ Prioridade', () => prioridadeForm(), 'pri')}</div>`);
  return caixa(titulo, (l.length ? l.map(s => linha(`${emHora(s.a)}–${emHora(s.b)} · ${esc(s.p.titulo)}<div class="small">${esc(s.p.dica || s.nome)}</div>`, 'Marcar', () => { marcarSugestao(s); commit(); toast('Marcado na agenda'); })).join('') : vazio('Nada a sugerir neste dia: aproveite para descansar.'))
    + (l.length > 1 ? `<div class="acts">${bt('Marcar tudo', () => { l.forEach(marcarSugestao); commit(); toast('Dia marcado'); }, 'pri')}</div>` : ''));
}
const prioridadesCaixa = () => caixa('Minhas prioridades', (prioridades().sort((a, b) => (b.peso || 1) - (a.peso || 1)).map(p => linha(`${esc(p.titulo)}<div class="small">${p.min} min · ${p.vezes}x por semana${p.fase ? ' · ' + (p.fase === 'ferias' ? 'férias' : 'aulas') : ''}${p.ate ? ' · até ' + br(p.ate) : ''}</div>`, ic('editar'), () => prioridadeForm(p))).join('') || vazio('Nenhuma ainda.'))
  + `<div class="acts">${bt('+ Prioridade', () => prioridadeForm(), 'pri')}${bt('Tempo máximo por dia', () => form('Tempo máximo sugerido por dia', [{ k: 'teto', t: 'Minutos', tipo: 'number', req: true }], { teto: db.cfg.teto || 180 }, o => { db.cfg.teto = o.teto || 180; }))}</div>`);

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
    + planoCaixa(diaSem)
    + contaDoDia(diaSem)
    + caixa(`Quando dá para estudar · ${diaSem === hoje() ? 'hoje' : DIAS[dow(diaSem)].toLowerCase()}`, jan.length ? jan.map(cartaoJanela).join('') : vazio(db.rotina.length ? 'Nenhuma janela livre neste dia.' : 'Monte sua semana para ver as janelas.'))
    + caixa('Agenda do dia', (blocos.length ? blocos.map(x => linha(`${x.uso === 'estudo' ? '<span class="tag ok">estudo</span> ' : ''}${esc(x.titulo)}<div class="small">${x.hora}${x.fim ? '–' + x.fim : ''}${x.mudou ? ' · mudado neste dia' : ''}</div>`, ic('editar'), () => mudarBloco(x.id, diaSem))).join('') : vazio('Nenhum bloco neste dia.'))
      + db.rotina.filter(r => valeRot(r, diaSem) && r.exc?.[diaSem]?.off).map(r => linha(`<s>${esc(r.titulo)}</s><div class="small">cancelado neste dia</div>`, 'desfazer', () => { delete r.exc[diaSem]; commit(); })).join('')
      + `<div class="acts">${bt('+ Bloco', () => rotina(), 'pri')}${bt('Montar minha semana', montarSemana)}</div><div class="acts">${bt('Este dia é diferente', () => perguntar(diaSem))}</div>`) + prioridadesCaixa();
}
