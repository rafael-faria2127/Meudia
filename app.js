/* ---------- extras inspirados em apps da área ---------- */
/* "Estudar amanhã 19h !" vira tarefa ou compromisso */
function interpretar(txt) {
  let t = ' ' + txt + ' ', d = '', hora = '', pri = '2', repete = '', m;
  const tira = r => { m = t.match(r); if (m) t = t.replace(m[0], ' '); return m; };
  const semana_ = n => { const i = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'].indexOf(n.toLowerCase().slice(0, 3).replace('á', 'a')); return addDias(hoje(), (i - dow(hoje()) + 7) % 7 || 7); };
  if (tira(/\s!+(?=\s)/) || /!\s*$/.test(t)) { pri = '1'; t = t.replace(/!+\s*$/, ' '); }
  if (tira(/\stod[oa]s?\s(?:os\s|as\s)?(dia|semana|m[eê]s)(?:es|s)?(?=\s)/i)) repete = /^d/i.test(m[1]) ? 'dia' : /^s/i.test(m[1]) ? 'semana' : 'mes';
  else if (tira(/\stod[oa]\s(domingo|segunda|terça|terca|quarta|quinta|sexta|sábado|sabado)(-feira)?(?=\s)/i)) { repete = 'semana'; d = semana_(m[1]); }
  if (!d) {
    if (tira(/\sdepois de amanh[ãa](?=\s)/i)) d = addDias(hoje(), 2);
    else if (tira(/\samanh[ãa](?=\s)/i)) d = addDias(hoje(), 1);
    else if (tira(/\shoje(?=\s)/i)) d = hoje();
    else if (tira(/\s(domingo|segunda|terça|terca|quarta|quinta|sexta|sábado|sabado)(-feira)?(?!\s+via)(?=\s)/i)) d = semana_(m[1]);
    else if (tira(/\s(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?(?=\s)/)) { d = `${m[3] || hoje().slice(0, 4)}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; if (isNaN(data(d)) || iso(data(d)) !== d) d = ''; else if (!m[3] && d < hoje()) d = addMeses(d, 12); }
    else if (tira(/\sdia\s([12]?\d|3[01])(?=\s)/i) && +m[1]) { let base = hoje().slice(0, 8) + '01'; if (+m[1] < +hoje().slice(8)) base = addMeses(base, 1); d = base.slice(0, 8) + m[1].padStart(2, '0'); if (iso(data(d)) !== d) d = ''; }
  }
  if (tira(/\smeio[- ]dia(?=\s)/i)) hora = '12:00';
  else if (tira(/\s(?:às|as)\s([01]?\d|2[0-3])(?:h([0-5]\d)?|:([0-5]\d))?(?=\s)/i) || (!/\s(por|durante)\s+\d{1,2}h/i.test(t) && tira(/\s([01]?\d|2[0-3])(?:h([0-5]\d)?|:([0-5]\d))(?=\s)/i) && (d || +m[1] >= 5 || (t += m[0], false)))) hora = m[1].padStart(2, '0') + ':' + (m[2] || m[3] || '00');
  return { titulo: t.replace(/\s+/g, ' ').trim(), data: d, hora, pri, repete };
}
function adicionarRapido(txt) {
  const x = interpretar(txt); if (!x.titulo) { toast('Escreva o que é, além do horário'); const c = $('#rapido'); if (c) c.value = txt; return; }
  if (x.hora && !x.repete) db.compromissos.push({ id: uid(), titulo: x.titulo, data: x.data || hoje(), hora: x.hora, fim: '', local: '' });
  else db.tarefas.push({ id: uid(), titulo: x.titulo + (x.hora ? ' às ' + x.hora : ''), data: x.data || hoje(), area: 'Pessoal', pri: x.pri, repete: x.repete, subs: '' });
  commit(); toast(x.hora && !x.repete ? `Compromisso em ${br(x.data || hoje())} às ${x.hora}` : `Tarefa para ${br(x.data || hoje())}${x.repete ? ', repetindo' : ''}`);
}
const rapidoCaixa = () => `<input id="rapido" type="text" placeholder="Adicionar: Estudar amanhã 19h" aria-label="Adicionar rápido" enterkeyhint="done" style="margin-bottom:12px">`;
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'rapido') { const t = e.target.value; e.target.value = ''; adicionarRapido(t); } });
function fecharDia() {
  const l = db.tarefas.filter(t => !t.feita && t.data && t.data <= hoje());
  if (!l.length) return toast('Nada pendente para amanhã');
  if (confirm(`Passar ${l.length} tarefa(s) pendente(s) para amanhã?`)) { l.forEach(t => t.data = addDias(hoje(), 1)); commit(); }
}
function matrizCaixa() {
  const ab = db.tarefas.filter(t => !t.feita), urg = t => t.data && t.data <= addDias(hoje(), 2), imp = t => t.pri === '1';
  const q = [['Fazer agora', 'importante e urgente', t => imp(t) && urg(t)], ['Agendar', 'importante, sem pressa', t => imp(t) && !urg(t)], ['Resolver rápido', 'urgente, menos importante', t => !imp(t) && urg(t)], ['Depois', 'sem pressa', t => !imp(t) && !urg(t)]];
  return caixa('Matriz de prioridades', q.map(([n, s, f]) => { const l = ab.filter(f); return `<details><summary>${n} · ${l.length}</summary><p class="small">${s}</p>${l.map(linhaTarefa).join('') || vazio('Vazio.')}</details>`; }).join(''));
}
const item = (lista, i) => editar('itens', 'item', [{ k: 'titulo', t: 'Item', req: true }], i, { lista, feito: false });
const lista = i => editar('listas', 'lista', [{ k: 'titulo', t: 'Nome da lista (ex.: Compras)', req: true }], i);
function listasCaixa() {
  return caixa('Listas', (db.listas.map(l => { const its = db.itens.filter(x => x.lista === l.id); return `<details data-l="${l.id}" ${abertas.has(l.id) ? 'open' : ''}><summary>${esc(l.titulo)} · ${its.filter(x => !x.feito).length}</summary>${its.map(x => `<div class="row"><input type="checkbox" data-item="${x.id}" ${x.feito ? 'checked' : ''} aria-label="${esc(x.titulo)}">${bt(`<span class="t">${x.feito ? '<s>' : ''}${esc(x.titulo)}${x.feito ? '</s>' : ''}</span>`, () => item(l.id, x), 'row')}</div>`).join('')}<div class="acts">${bt('+ Item', () => item(l.id))}${bt('Limpar marcados', () => { db.itens = db.itens.filter(x => x.lista !== l.id || !x.feito); commit(); })}${bt('Editar lista', () => lista(l))}</div></details>`; }).join('') || vazio('Crie listas de compras, materiais ou o que quiser.')) + `<div class="acts">${bt('+ Lista', () => lista())}</div>`);
}
const abertas = new Set();
document.addEventListener('toggle', e => { const id = e.target.dataset?.l; if (id) e.target.open ? abertas.add(id) : abertas.delete(id); }, true);
document.addEventListener('change', e => { const id = e.target.dataset?.item; if (!id) return; const x = db.itens.find(i => i.id === id); if (x) { x.feito = e.target.checked; commit(); } });
const meta = i => editar('metas', 'meta', [{ k: 'titulo', t: 'Meta', req: true }, { k: 'alvo', t: 'Objetivo (número)', tipo: 'number', req: true }, { k: 'atual', t: 'Quanto já fez', tipo: 'number' }, { k: 'unidade', t: 'Unidade (aulas, livros, km)' }, { k: 'prazo', t: 'Prazo', tipo: 'date' }], i, { atual: 0 });
function metasCaixa() {
  return caixa('Metas', (db.metas.map(m => { const pc = m.alvo ? Math.min(100, (+m.atual || 0) / m.alvo * 100) : 0, falta = Math.max(0, m.alvo - (+m.atual || 0)), d = m.prazo ? dias(hoje(), m.prazo) : 0; return linha(`${esc(m.titulo)}<div class="small">${dec(+m.atual || 0)} de ${dec(+m.alvo)} ${esc(m.unidade || '')}${d > 0 && falta ? ` · ${dec(falta / d, 1)} por dia até ${br(m.prazo)}` : ''}</div><div class="bar"><i style="width:${pc}%"></i></div>`, dec(pc, 0) + '%', () => meta(m)); }).join('') || vazio('Acompanhe um objetivo com número e prazo.')) + `<div class="acts">${bt('+ Meta', () => meta())}</div>`);
}
function mapaHabito(h) {
  const ini = addDias(hoje(), -dow(hoje()) - 49);
  return `<div class="mapa" role="img" aria-label="Últimas 8 semanas">${[...Array(56)].map((_, i) => { const d = addDias(ini, i); return `<i class="${d > hoje() ? 'f' : h.feitos?.includes(d) ? 'on' : ''}" title="${br(d)}"></i>`; }).join('')}</div>`;
}
function buscaGeral() {
  form('Buscar em tudo', [{ k: 'q', t: 'Palavra', req: true }], {}, o => {
    const q = o.q.toLowerCase(), r = [];
    [['tarefas', 'Tarefa'], ['compromissos', 'Compromisso'], ['notas', 'Anotação'], ['rotina', 'Rotina'], ['datas', 'Data'], ['itens', 'Item de lista'], ['metas', 'Meta']].forEach(([c, n]) => db[c].forEach(x => { if (`${x.titulo || ''} ${x.texto || ''} ${x.local || ''}`.toLowerCase().includes(q)) r.push(`${n}: ${x.titulo}${x.data ? ' · ' + br(x.data) : ''}`); }));
    setTimeout(() => { const d = $('#dlg'); d.innerHTML = `<h2>${r.length} resultado(s)</h2>${r.slice(0, 50).map(t => linha(esc(t))).join('') || vazio('Nada encontrado.')}<div class="acts"><button type="button" class="pri" id="okb">Fechar</button></div>`; d.querySelector('#okb').onclick = () => d.close(); d.showModal(); }, 50);
    return true;
  });
}
/* ---------- feriados nacionais (BrasilAPI) ---------- */
async function feriadosWeb() {
  const ano = +hoje().slice(0, 4), l = [];
  for (const a of [ano, ano + 1]) l.push(...(await pegar('https://brasilapi.com.br/api/feriados/v1/' + a)).map(x => ({ d: x.date, n: x.name })));
  db.cfg.feriados = l;
}
feriadosWeb.rotulo = 'feriados';
const feriadoDe = d => db.cfg.feriados?.find(x => x.d === d)?.n || '';
function feriadosCaixa() {
  const l = (db.cfg.feriados || []).filter(x => x.d >= hoje()).slice(0, 3);
  return l.length ? caixa('Próximos feriados', l.map(x => linha(`${esc(x.n)}<div class="small">${br(x.d)}</div>`, quando(x.d))).join('')) : '';
}
const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const AREAS = ['Pessoal', 'Trabalho', 'Faculdade', 'Concurso', 'Treino', 'Casa', 'Saúde'];
let dia = hoje(), filtro = 'abertas', busca = '', mes = hoje().slice(0, 7), foco = { fim: 0, rest: 25 * 60, min: 25, t: null };
const agora = () => new Date().toTimeString().slice(0, 5);
const dow = d => data(d).getDay();
const valeRot = (r, d) => (r.dias || []).includes(dow(d)) && (!r.de || d >= r.de) && (!r.ate || d <= r.ate);
/* linha do tempo do dia: rotina fixa + compromissos */
const noDia = (r, d) => { const e = r.exc?.[d]; return e ? { ...r, ...e, rot: true, mudou: true } : { ...r, rot: true }; };
const linhaDoDia = d => [...ajustaDia(d, db.rotina.filter(r => valeRot(r, d)).map(r => noDia(r, d)).filter(r => !r.off)), ...db.compromissos.filter(c => c.data === d)].sort((a, b) => (a.hora || '00:00').localeCompare(b.hora || '00:00'));
const ordem = (a, b) => (a.feita ? 1 : 0) - (b.feita ? 1 : 0) || (a.data || '9999').localeCompare(b.data || '9999') || (a.pri || 2) - (b.pri || 2);
function concluir(t) {
  t.feita = t.feita ? '' : hoje();
  /* tarefa que repete: cria a próxima uma única vez */
  if (t.feita && t.repete && !t.gerou) {
    let prox = t.data || hoje();
    const diaMes = t.diaMes || +prox.slice(8), mensal = d => { const m = addMeses(d.slice(0, 8) + '01', 1), fim = new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate(); return m.slice(0, 8) + String(Math.min(diaMes, fim)).padStart(2, '0'); };
    do prox = t.repete === 'dia' ? addDias(prox, 1) : t.repete === 'semana' ? addDias(prox, 7) : mensal(prox); while (prox <= hoje());
    const serie = t.serie || t.id, novoId = serie + '-' + prox.replace(/-/g, '');
    t.gerou = true; if (!db.tarefas.some(x => x.id === novoId)) db.tarefas.push({ ...t, serie, diaMes, subs: (t.subs || '').replace(/^\s*x /gim, ''), id: novoId, data: prox, feita: '', gerou: false });
  }
  commit();
}
const sequencia = h => { let n = 0, d = hoje(); if (!h.feitos?.includes(d)) d = addDias(d, -1); for (let i = 0; i < 1000; i++, d = addDias(d, -1)) { if (!(h.dias?.length ? h.dias : [0, 1, 2, 3, 4, 5, 6]).includes(dow(d))) continue; if (!h.feitos?.includes(d)) break; n++; } return n; };
const taxa = h => { const ini = [h.desde, ...(h.feitos || [])].filter(Boolean).sort()[0] || hoje(); const l = [...Array(30)].map((_, i) => addDias(hoje(), -i)).filter(d => d >= ini && (d < hoje() || h.feitos?.includes(d)) && (!h.dias?.length || h.dias.includes(dow(d)))); return l.length ? Math.round(l.filter(d => h.feitos?.includes(d)).length / l.length * 100) : 0; };
const habitosDe = d => db.habitos.filter(h => !h.dias?.length || h.dias.includes(dow(d)));
const marcar = (h, d) => { h.feitos = h.feitos || []; h.feitos = h.feitos.includes(d) ? h.feitos.filter(x => x !== d) : [...h.feitos, d]; commit(); };

/* ---------- formulários ---------- */
const CT = [{ k: 'titulo', t: 'O que fazer', req: true }, { k: 'data', t: 'Prazo', tipo: 'date' }, { k: 'area', t: 'Área', tipo: 'select', op: AREAS }, { k: 'pri', t: 'Prioridade', tipo: 'select', op: [['1', 'Alta'], ['2', 'Normal'], ['3', 'Baixa']], v: '2' }, { k: 'repete', t: 'Repetir', tipo: 'select', op: [['', 'Não'], ['dia', 'Todo dia'], ['semana', 'Toda semana'], ['mes', 'Todo mês']] }, { k: 'subs', t: 'Subtarefas (uma por linha; comece com x para marcar feita)', tipo: 'area' }, { k: 'obs', t: 'Anotações', tipo: 'area' }];
const subs = t => { const l = (t.subs || '').split('\n').filter(s => s.trim()); return l.length ? ` · ${l.filter(s => /^x /i.test(s.trim())).length}/${l.length} subtarefas` : ''; };
const tarefa = (i, p) => editar('tarefas', 'tarefa', CT, i, { data: dia, area: 'Pessoal', ...p });
const CC = [{ k: 'titulo', t: 'Compromisso', req: true }, { k: 'data', t: 'Data', tipo: 'date', req: true }, { k: 'hora', t: 'Início', tipo: 'time' }, { k: 'fim', t: 'Fim', tipo: 'time' }, { k: 'local', t: 'Local' }];
const compromisso = i => editar('compromissos', 'compromisso', CC, i, { data: dia });
const CR = [{ k: 'titulo', t: 'Atividade', req: true }, { k: 'dias', t: 'Dias da semana', tipo: 'days' }, { k: 'hora', t: 'Início', tipo: 'time', req: true }, { k: 'fim', t: 'Fim', tipo: 'time' }, { k: 'de', t: 'Vale a partir de (opcional)', tipo: 'date' }, { k: 'ate', t: 'Vale até (opcional)', tipo: 'date' }, { k: 'uso', t: 'Neste horário', tipo: 'select', op: [['', 'Estou ocupado'], ['livre', 'Sobra tempo, dá para estudar'], ['estudo', 'É horário de estudo']] }, { k: 'net', t: 'Tem internet?', tipo: 'select', op: [['sim', 'Sim'], ['nao', 'Não']] }, { k: 'caderno', t: 'Dá para usar caderno?', tipo: 'select', op: [['sim', 'Sim'], ['nao', 'Não']] }];
const rotina = i => editar('rotina', 'bloco da rotina', CR, i, { dias: [1, 2, 3, 4, 5] });
const habito = i => editar('habitos', 'hábito', [{ k: 'titulo', t: 'Hábito', req: true }, { k: 'dias', t: 'Dias (nenhum marcado = todos)', tipo: 'days' }], i, { feitos: [], desde: hoje() });
const contagem = i => editar('datas', 'data importante', [{ k: 'titulo', t: 'Nome', req: true }, { k: 'data', t: 'Data', tipo: 'date', req: true }], i);
const nota = i => editar('notas', 'anotação', [{ k: 'titulo', t: 'Título', req: true }, { k: 'texto', t: 'Texto', tipo: 'area' }], i, { data: hoje() });
const atalho = i => editar('atalhos', 'atalho', [{ k: 'titulo', t: 'Nome', req: true }, { k: 'url', t: 'Endereço (https://…)', req: true }], i);

/* ---------- foco ---------- */
const mmss = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
const restam = () => foco.fim ? Math.max(0, Math.round((foco.fim - Date.now()) / 1000)) : foco.rest;
function tic() {
  const el = $('#crono'); if (el) el.textContent = mmss(restam());
  if (foco.fim && Date.now() >= foco.fim) {
    foco.fim = 0; foco.rest = foco.min * 60; clearInterval(foco.t);
    navigator.vibrate?.([300, 100, 300]);
    if (!locked) { registraFoco(); toast('Tempo de foco concluído!'); }
  }
}
/* o fim do foco fica guardado: se o app bloquear, o tempo é registrado ao entrar de novo */
const PEND = 'rf_meudia_foco';
function registraFoco() {
  const p = ler(PEND); if (!p || p.fim > Date.now()) return;
  localStorage.removeItem(PEND); db.focos.push({ id: uid(), data: iso(new Date(p.fim)), min: p.min }); commit();
}
const iniciarFoco = () => { if (foco.fim) { foco.rest = restam(); foco.fim = 0; clearInterval(foco.t); localStorage.removeItem(PEND); } else { foco.fim = Date.now() + foco.rest * 1000; localStorage.setItem(PEND, JSON.stringify({ fim: foco.fim, min: foco.min })); clearInterval(foco.t); foco.t = setInterval(tic, 500); } render(); };
const tempo = m => { localStorage.removeItem(PEND); clearInterval(foco.t); foco = { fim: 0, rest: m * 60, min: m, t: null }; render(); };

/* ---------- telas ---------- */
const linhaTarefa = t => `<div class="row"><input type="checkbox" data-tar="${t.id}" ${t.feita ? 'checked' : ''} aria-label="Concluir ${esc(t.titulo)}">${bt(`<span class="t">${t.feita ? '<s>' : ''}${esc(t.titulo)}${t.feita ? '</s>' : ''}<div class="small ${!t.feita && t.data && t.data < hoje() ? 'red' : ''}">${t.area || ''}${t.data ? ' · ' + br(t.data) + ' (' + quando(t.data) + ')' : ''}${t.pri === '1' ? ' · prioridade alta' : ''}${subs(t)}</div></span>`, () => tarefa(t), 'row')}</div>`;
const linhaHab = (h, d) => `<div class="row"><input type="checkbox" data-hab="${h.id}" data-d="${d}" ${h.feitos?.includes(d) ? 'checked' : ''} aria-label="${esc(h.titulo)}">${bt(`<span class="t">${esc(h.titulo)}</span><span class="r small">${sequencia(h)} ${ic('fogo')}</span>`, () => habito(h), 'row')}</div>`;
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.tar) concluir(db.tarefas.find(x => x.id === t.dataset.tar));
  else if (t.dataset.hab) marcar(db.habitos.find(x => x.id === t.dataset.hab), t.dataset.d);
  else if (t.id === 'irdia' && t.value) { dia = t.value; mes = dia.slice(0, 7); render(); }
  else if (t.id === 'busca') { busca = t.value; t.blur(); render(); }
});
const horario = (x, d) => { const h = x.hora ? x.hora + (x.fim ? '–' + x.fim : '') : 'dia todo'; const noAr = d === hoje() && x.hora && x.hora <= agora() && (x.fim || x.hora) > agora(); return linha(`${noAr ? '<span class="tag ok">agora</span> ' : ''}${esc(x.titulo)}<div class="small">${h}${x.local ? ' · ' + esc(x.local) : ''}</div>`, x.rot ? '' : ic('editar'), () => x.rot ? mudarBloco(x.id, d) : compromisso(db.compromissos.find(c => c.id === x.id))); };

function vHoje() {
  const d = hoje(); dia = d;
  const l = linhaDoDia(d), atualB = l.find(x => x.hora && x.hora <= agora() && (x.fim || x.hora) > agora()), prox = l.find(x => x.hora > agora());
  const tar = db.tarefas.filter(t => (!t.feita && (!t.data || t.data <= d)) || t.feita === d).sort(ordem);
  const hab = habitosDe(d), feitos = tar.filter(t => t.feita).length + hab.filter(h => h.feitos?.includes(d)).length, total = tar.length + hab.length;
  const copos = db.cfg['agua_' + d] || 0, meta = db.cfg.metaAgua || 8;
  const datas = db.datas.filter(x => x.data >= d).sort((a, b) => a.data.localeCompare(b.data)).slice(0, 4);
  const h = new Date().getHours();
  const vazioTotal = !db.rotina.length && !db.tarefas.length && !db.habitos.length;
  const pct = total ? Math.round(feitos / total * 100) : 0;
  return `<div class="hero hoje"><div class="txt"><div class="small">${h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'} · ${br(d)}</div><big>${atualB ? esc(atualB.titulo) : prox ? esc(prox.titulo) : 'Tempo livre'}</big><div class="small">${atualB ? 'Agora' + (atualB.fim ? ', até ' + atualB.fim : '') + (prox ? ' · depois: ' + esc(prox.titulo) + ' às ' + prox.hora : '') : prox ? 'Às ' + prox.hora : 'Nada mais marcado hoje'}</div><div class="small">${total ? feitos + ' de ' + total + ' tarefas e hábitos feitos' : 'Sem tarefas ou hábitos para hoje'}</div></div>${total ? anel(pct, pct + '% das tarefas e hábitos de hoje') : ''}</div>`
    + (vazioTotal ? caixa('Comece por aqui', vazio('Importe o arquivo com a sua rotina (enviado junto com o app) ou cadastre os blocos em Agenda.') + `<div class="acts">${bt('Importar minha rotina', () => { picking = Date.now(); $('#arq').click(); }, 'pri')}</div>`) : '')
    + rapidoCaixa() + `<div class="quick tres">${bt(ic('tarefa') + 'Tarefa', () => tarefa(), 'pri')}${bt(ic('calendario') + 'Compromisso', () => compromisso())}${bt(ic('editar') + 'Anotação', () => nota())}</div><div class="grid">`
    + confirmarCaixa() + (prioridades().length ? planoCaixa(d) + (db.rotina.length ? avisoSemRede() : '') : estudoHoje()) + tempoCaixa() + feriadosCaixa() + corpoCaixa(d) + caixa('Meu horário', linhaTempo(l, d))
    + caixa('Tarefas de hoje', tar.length ? tar.map(linhaTarefa).join('') : vazio('Nada pendente por hoje.'))
    + caixa('Hábitos', hab.length ? hab.map(x => linhaHab(x, d)).join('') : vazio('Crie hábitos na aba Hábitos.'))
    + caixa('Água', `<div>${copos} de ${meta} copos</div><div class="bar"><i style="width:${Math.min(100, copos / meta * 100)}%"></i></div><div class="acts">${bt('− 1', () => { db.cfg['agua_' + d] = Math.max(0, copos - 1); commit(); })}${bt('+ 1 copo', () => { db.cfg['agua_' + d] = copos + 1; commit(); }, 'pri')}${bt('Meta', () => form('Meta de água', [{ k: 'metaAgua', t: 'Copos por dia', tipo: 'number', req: true }], { metaAgua: meta }, o => { db.cfg.metaAgua = o.metaAgua || 8; }))}</div>`)
    + metasRumoCaixa()
    + caixa('Contagem regressiva', (datas.length ? datas.map(x => linha(`${esc(x.titulo)}<div class="small">${br(x.data)}</div>`, dias(d, x.data) + ' dias', () => contagem(x))).join('') : vazio('Adicione provas e prazos.')) + `<div class="acts">${bt('+ Data', () => contagem())}</div>`)
    + caixa('Meus apps', `<div class="acts">${db.atalhos.map(a => /^https:\/\//.test(a.url) ? `<a href="${esc(a.url)}" target="_blank" rel="noopener" style="flex:1"><button type="button" style="width:100%">${esc(a.titulo)}</button></a>` : '').join('')}</div><div class="acts">${bt('+ Atalho', () => atalho())}${db.atalhos.length ? bt('Editar', () => form('Editar atalho', [{ k: 'id', t: 'Qual', tipo: 'select', op: db.atalhos.map(a => [a.id, a.titulo]) }], {}, o => { setTimeout(() => atalho(db.atalhos.find(a => a.id === o.id))); })) : ''}</div>`) + '</div>';
}
function calendario() {
  const ini = mes + '-01', vaz = dow(ini), n = new Date(+mes.slice(0, 4), +mes.slice(5), 0).getDate();
  const cel = [...Array(vaz)].map(() => '<span></span>').concat([...Array(n)].map((_, i) => { const d = mes + '-' + String(i + 1).padStart(2, '0'), q = db.compromissos.filter(c => c.data === d).length + db.tarefas.filter(t => !t.feita && t.data === d).length + db.datas.filter(x => x.data === d).length; return bt(`${i + 1}<br><small>${q ? '●'.repeat(Math.min(3, q)) : '&nbsp;'}</small>`, () => { dia = d; render(); }, d === dia ? 'pri dia' : 'dia'); }));
  return caixa(data(ini).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }), `<div class="cal">${['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(x => `<b>${x}</b>`).join('')}${cel.join('')}</div><div class="acts">${bt('‹ Mês', () => { mes = addMeses(ini, -1).slice(0, 7); render(); })}${bt('Mês ›', () => { mes = addMeses(ini, 1).slice(0, 7); render(); })}</div>`);
}
function vAgenda() {
  const ini = addDias(dia, -dow(dia));
  return `<div class="acts" style="margin-bottom:8px">${bt('‹ Semana', () => { dia = addDias(dia, -7); mes = dia.slice(0, 7); render(); })}${bt('Hoje', () => { dia = hoje(); mes = dia.slice(0, 7); render(); })}${bt('Semana ›', () => { dia = addDias(dia, 7); mes = dia.slice(0, 7); render(); })}</div><input type="date" id="irdia" value="${dia}" aria-label="Ir para a data">`
    + `<div class="chips" style="margin-top:8px">${[...Array(7)].map((_, i) => { const d = addDias(ini, i), n = db.compromissos.filter(c => c.data === d).length + db.tarefas.filter(t => !t.feita && t.data === d).length; return bt(`${DIAS[i].slice(0, 3)} ${d.slice(8)}${n ? ' •' + n : ''}`, () => { dia = d; mes = d.slice(0, 7); render(); }, d === dia ? 'on' : ''); }).join('')}</div><div class="grid">` + calendario()
    + caixa(br(dia), (linhaDoDia(dia).map(x => horario(x, dia)).join('') || vazio('Nada marcado.')) + (feriadoDe(dia) ? `<p class="small ok">Feriado nacional: ${esc(feriadoDe(dia))}</p>` : '') + db.tarefas.filter(t => t.data === dia).sort(ordem).map(linhaTarefa).join('') + db.rotina.filter(r => valeRot(r, dia) && r.exc?.[dia]?.off).map(r => linha(`<s>${esc(r.titulo)}</s><div class="small">cancelado neste dia</div>`, 'desfazer', () => { delete r.exc[dia]; commit(); })).join('') + `<div class="acts">${bt('+ Compromisso', () => compromisso(), 'pri')}${bt('+ Tarefa', () => tarefa())}</div>`)
    + calendarioFatec() + periodosCaixa() + caixa('Rotina fixa', (db.rotina.length ? [...db.rotina].sort((a, b) => a.hora.localeCompare(b.hora)).map(r => linha(`${esc(r.titulo)}<div class="small">${(r.dias || []).map(i => DIAS[i].slice(0, 3)).join(', ')} · ${r.hora}${r.fim ? '–' + r.fim : ''}${r.de ? ' · desde ' + br(r.de) : ''}${r.ate ? ' · até ' + br(r.ate) : ''}</div>`, ic('editar'), () => rotina(r))).join('') : vazio('Nenhum bloco ainda.')) + `<div class="acts">${bt('+ Bloco', () => rotina(), 'pri')}</div>`)
    + caixa('Calendário da Samsung', vazio('Gera um arquivo com compromissos, tarefas e rotina, com alarmes. Abra o arquivo com o Calendário. Importar de novo pode duplicar.') + `<div class="acts">${bt(ic('calendario') + 'Compromissos e prazos', () => exportar(false), 'pri')}${bt('Rotina semanal', () => exportar(true))}</div>`) + '</div>';
}
function exportar(rot) {
  const h = hoje();
  const ev = rot ? db.rotina.filter(r => r.dias?.length && (!r.ate || r.ate >= h)).map(r => { let d = r.de && r.de > h ? r.de : h; while (!r.dias.includes(dow(d))) d = addDias(d, 1); return { id: r.id, titulo: r.titulo, data: d, hora: r.hora, fim: r.fim, semanal: r.dias, ate: r.ate, aviso: 15, fora: [...new Set([...Object.keys(r.exc || {}).filter(x => x >= h), ...[...Array(370)].map((_, i) => addDias(h, i)).filter(x => r.dias.includes(dow(x)) && ((ehAula(r) && !temAula(x)) || (ehTrabalho(r) && respostaDe(x)?.trab === 'nao')))])] }; }).concat(db.rotina.flatMap(r => Object.entries(r.exc || {}).filter(([d, e]) => d >= h && !e.off && (!ehAula(r) || temAula(d)) && (!ehTrabalho(r) || respostaDe(d)?.trab !== 'nao')).map(([d, e]) => ({ id: r.id + '-' + d, titulo: r.titulo, data: d, hora: e.hora || r.hora, fim: e.fim ?? r.fim, aviso: 15 }))))
    : [...db.compromissos.filter(c => c.data >= h), ...db.tarefas.filter(t => !t.feita && t.data >= h).map(t => ({ id: t.id, titulo: 'Tarefa: ' + t.titulo, data: t.data })), ...db.datas.filter(x => x.data >= h)];
  if (!ev.length) return alert('Não há nada futuro para exportar.');
  baixar(rot ? 'meudia-rotina.ics' : 'meudia-agenda.ics', ics(ev), 'text/calendar');
}
function vTarefasBase() {
  const f = { abertas: t => !t.feita, feitas: t => t.feita, semana: t => !t.feita && t.data && t.data <= addDias(hoje(), 7) }[filtro] || (t => !t.feita && t.area === filtro);
  const l = db.tarefas.filter(f).filter(t => (t.titulo + ' ' + (t.obs || '')).toLowerCase().includes(busca.toLowerCase())).sort(ordem);
  const atras = db.tarefas.filter(t => !t.feita && t.data && t.data < hoje());
  return `<div class="acts" style="margin-bottom:8px">${bt('+ Tarefa', () => tarefa(null, { data: '' }), 'pri')}</div><input id="busca" type="search" placeholder="Buscar e apertar Enter" value="${esc(busca)}" aria-label="Buscar tarefa" style="margin-bottom:8px">${atras.length ? `<div class="acts" style="margin:0 0 8px">${bt(`Passar ${atras.length} atrasada(s) para hoje`, () => { atras.forEach(t => t.data = hoje()); commit(); })}</div>` : ''}<div class="chips">${['abertas', 'semana', ...AREAS, 'feitas'].map(x => bt(x === 'abertas' ? 'Todas abertas' : x === 'semana' ? 'Próximos 7 dias' : x === 'feitas' ? 'Feitas' : x, () => { filtro = x; render(); }, filtro === x ? 'on' : '')).join('')}</div>`
    + caixa('', l.length ? l.map(linhaTarefa).join('') : vazio('Nenhuma tarefa aqui.'))
    + (filtro === 'feitas' && l.length ? `<div class="acts">${bt('Apagar feitas há mais de 30 dias', () => { if (confirm('Apagar as tarefas concluídas há mais de 30 dias?')) { db.tarefas = db.tarefas.filter(t => !t.feita || t.feita >= addDias(hoje(), -30)); commit(); } }, 'bad')}</div>` : '');
}
function vTarefas() {
  return vTarefasBase() + `<div style="margin-top:12px">` + matrizCaixa() + `<div class="acts">${bt('Fechar o dia', fecharDia)}</div></div>`;
}
function vHabitos() {
  const ult = [...Array(7)].map((_, i) => addDias(hoje(), i - 6));
  return `<div class="acts" style="margin-bottom:12px">${bt('+ Hábito', () => habito(), 'pri')}</div>` + (db.habitos.length ? db.habitos.map(h => caixa(esc(h.titulo), `<div class="small">Sequência: ${sequencia(h)} ${ic('fogo')} · ${taxa(h)}% nos últimos 30 dias</div>${mapaHabito(h)}<div class="sete">${ult.map(d => bt(`${DIAS[dow(d)].slice(0, 3)}<b>${d.slice(8)}</b>`, () => marcar(h, d), h.feitos?.includes(d) ? 'on' : d === hoje() ? 'hj' : '')).join('')}</div><div class="acts">${bt('Editar', () => habito(h))}</div>`)).join('') : caixa('', vazio('Ex.: estudar 1 hora, treinar, ler, dormir cedo.')));
}
function vFoco() {
  return melhorHora() + semanaEstudoCaixa() + vSemana() + `<div class="hero" style="text-align:center">Foco para estudar<big id="crono" style="font-size:56px">${mmss(restam())}</big><div class="small">Se o app bloquear, o tempo é registrado quando você entrar de novo.</div></div><div class="acts">${[15, 25, 50].map(m => bt(m + ' min', () => tempo(m), foco.min === m ? 'pri' : '')).join('')}</div><div class="acts" style="margin-bottom:12px">${bt(foco.fim ? 'Pausar' : 'Começar', iniciarFoco, 'pri')}${bt('Zerar', () => tempo(foco.min))}</div>`
    + `<div class="acts">${bt('Registrar estudo feito fora do cronômetro', () => form('Registrar foco', [{ k: 'min', t: 'Minutos', tipo: 'number', req: true }, { k: 'data', t: 'Data', tipo: 'date', req: true }], { data: hoje() }, o => { if (o.min > 0) db.focos.push({ id: uid(), ...o }); }))}</div>`;
}
const CF = [{ k: 'titulo', t: 'Matéria', req: true }, { k: 'faltas', t: 'Faltas', tipo: 'number', v: 0 }, { k: 'limite', t: 'Máximo de faltas permitido', tipo: 'number' }, { k: 'notas', t: 'Notas (separe com ;)' }, { k: 'media', t: 'Média para passar', tipo: 'number' }];
const materia = i => editar('materias', 'matéria', CF, i);
const mediaNotas = m => { const l = String(m.notas || '').split(';').filter(x => x.trim()).map(num); return l.length ? dec(l.reduce((a, b) => a + b, 0) / l.length, 2) : ''; };
function faculdade() {
  return caixa('Faculdade', (db.materias.map(m => { const md = mediaNotas(m); return `<div class="row">${bt(`<span class="t">${esc(m.titulo)}<div class="small ${+m.limite && +m.faltas >= m.limite * .75 ? 'red' : ''}">Faltas: ${+m.faltas || 0}${+m.limite ? ' de ' + m.limite : ''}${md !== '' ? ' · média ' + md + (+m.media ? (num(md) >= m.media ? ' ✔' : ' (mínimo ' + m.media + ')') : '') : ''}</div></span>`, () => materia(m), 'row')}${bt('+1 falta', () => { m.faltas = (+m.faltas || 0) + 1; commit(); })}</div>`; }).join('') || vazio('Cadastre as matérias quando as aulas voltarem.')) + `<div class="acts">${bt('+ Matéria', () => materia(), 'pri')}</div>`);
}
function resumo() {
  const ini = addDias(hoje(), -6);
  return caixa('Meus últimos 7 dias', linha('Tarefas concluídas', db.tarefas.filter(t => t.feita >= ini && t.feita).length) + linha('Minutos de foco', db.focos.filter(f => f.data >= ini).reduce((a, f) => a + f.min, 0)) + linha('Hábitos marcados', db.habitos.reduce((a, h) => a + (h.feitos || []).filter(d => d >= ini).length, 0)));
}
function vMais() {
  return '<div class="grid">' + horasCaixa() + metasRumoCaixa() + listasCaixa() + metasCaixa() + faculdade() + resumo() + caixa('Anotações', (db.notas.length ? [...db.notas].reverse().map(n => linha(`${esc(n.titulo)}<div class="small">${esc((n.texto || '').slice(0, 90))}</div>`, ic('editar'), () => nota(n))).join('') : vazio('Nenhuma anotação.')) + `<div class="acts">${bt('+ Anotação', () => nota())}${bt('Buscar em tudo', buscaGeral)}</div>`)
    + caixa('Ajuda', `<details><summary>Treino, dieta e metas</summary><p>O Ritmo mostra o treino do Evolua e o cardápio do Prato depois que você abre esses apps neste aparelho, no mesmo navegador. As metas vêm do Rumo: se a senha for diferente, toque em “Trazer metas”.</p><p>Na linha do tempo, toque em “Fiz” no bloco de estudo para contar na meta da semana.</p></details><details><summary>Como usar</summary><p>“Hoje” mostra o horário, as tarefas e os hábitos do dia. Em “Agenda” você muda a rotina. Toque em qualquer item para editar ou excluir.</p></details><details><summary>Minha semana e estudo</summary><p>Em “Estudo”, toque em “Montar minha semana” e informe os horários. O app mostra o tempo livre, o que cabe nele e permite marcar o estudo.</p><p>Em feriado e recesso a faculdade e a van saem sozinhas. O app pergunta sobre trabalho, aula e serviço extra em “Preciso confirmar com você”. Cadastre o recesso em “Agenda”.</p><p>“Meu plano” sugere o que fazer em cada janela, separado em férias e aulas. Ajuste em “Minhas prioridades”, no fim da aba “Estudo”.</p><p>Se algo mudar no dia, toque no bloco e escolha “Só” aquele dia ou “Toda semana”.</p></details><details><summary>Avisos no celular</summary><p>O app não avisa fechado. Na Agenda, exporte para o Calendário da Samsung, que toca os alarmes.</p></details><details><summary>Seus dados</summary><p>Ficam cifrados com sua senha. Faça backup todo mês.</p></details>`)
    + vAjustesBase() + '</div>';
}
function retomarFoco() { const p = ler(PEND); if (!p || p.fim <= Date.now() || foco.fim) return; clearInterval(foco.t); foco = { fim: p.fim, min: p.min, rest: p.min * 60, t: setInterval(tic, 500) }; }
function limpar() { retomarFoco(); dia = hoje(); const ir_ = location.hash.slice(1); if (CFG.telas.some(t => t.id === ir_)) tab = ir_; setTimeout(sincronizarApps, 800); setTimeout(registraFoco); setTimeout(prazosFatec); Object.keys(db.cfg).filter(k => k.startsWith('agua_') && k.slice(5) < addDias(hoje(), -60)).forEach(k => delete db.cfg[k]); }
/* atualiza o "agora" a cada minuto */
setInterval(() => { const f = document.activeElement; if (!locked && tab === 'hoje' && !$('#dlg').open && !$('#rapido')?.value && !/^(INPUT|TEXTAREA|SELECT)$/.test(f?.tagName || '')) render(); }, 60000);
iniciar({ id: 'meudia', nome: 'Ritmo', logo: 'ritmo', semana: true, colecoes: ['rotina', 'compromissos', 'tarefas', 'habitos', 'datas', 'notas', 'focos', 'atalhos', 'materias', 'listas', 'itens', 'metas'], fontes: [feriadosWeb], aoAbrir: limpar,
  telas: [{ id: 'hoje', nome: 'Hoje', icone: 'sol', titulo: 'Ritmo', ver: vHoje }, { id: 'agenda', nome: 'Agenda', icone: 'calendario', ver: vAgenda }, { id: 'tarefas', nome: 'Tarefas', icone: 'tarefa', ver: vTarefas }, { id: 'habitos', nome: 'Hábitos', icone: 'fogo', ver: vHabitos }, { id: 'foco', nome: 'Estudo', icone: 'livro', ver: vFoco }, { id: 'mais', nome: 'Mais', icone: 'ajustes', ver: vMais }] });
