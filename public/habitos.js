const SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const iso = (d) => d.toLocaleDateString('sv');
const data = (s) => new Date(s + 'T12:00');
const somar = (s, n) => { const d = data(s); d.setDate(d.getDate() + n); return iso(d); };
const curta = (s) => `${SEMANA[data(s).getDay()]}, ${s.slice(8)}/${s.slice(5, 7)}`;
const fds = (s) => [0, 6].includes(data(s).getDay());
const seguro = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const AGUA = { id: 'agua', nome: 'Beber água', tipo: 'geral' };
let H, sel = null, ano = null, sub = '', info = '';

const hoje = () => iso(new Date());
const dia = () => sel || hoje();
const meta = (d) => H.metas.filter((m) => m.desde <= d).at(-1)?.ml || 2000;
const ativo = (h, d) => (h.tipo === 'dia' ? h.data === d
  : h.inicio <= d && (!h.fim || d <= h.fim) && (h.tipo === 'geral' || (h.tipo === 'fds') === fds(d)));
const previstos = (d) => [...(d >= H.inicio ? [AGUA] : []), ...H.itens.filter((h) => ativo(h, d))];
const feito = (h, d) => (h.id === 'agua' ? (H.agua[d] || 0) >= meta(d) : !!H.feitos[d]?.includes(h.id));
const total = (d) => previstos(d).filter((h) => feito(h, d)).length;
const gravar = () => Dados.salvar('habitos', H);

async function abrirHabitos(pagina) {
  sub = pagina || '';
  H = await Dados.ler('habitos') || { inicio: hoje(), itens: [], feitos: {}, agua: {}, metas: [] };
  await gravar();
  if (!location.hash.startsWith('#/habitos')) return;
  desenharHabitos();
  const atual = document.querySelector('.hoje');
  if (atual) atual.parentNode.scrollLeft = atual.offsetLeft - (atual.parentNode.clientWidth - atual.offsetWidth) / 2;
  const semana = document.querySelector('[data-hoje]');
  if (semana) semana.closest('.ano').scrollLeft = semana.offsetLeft - 200;
}

const mais = (tipo) => `<button class="mais" data-h="novo" data-v="${tipo}" aria-label="Adicionar hábito">${icone('mais')}</button>`;
const titulo = (t, extra = '') => `<div class="linha"><h2>${t}</h2>${extra}</div>`;

function lista(itens, d) {
  if (!itens.length) return '<span>Nenhum hábito. Adicione um!</span>';
  return itens.map((h) => `<button class="habito${feito(h, d) ? ' ok' : ''}" data-h="marcar" data-v="${h.id}" aria-pressed="${feito(h, d)}"
    ${h.id === 'agua' || d > hoje() ? 'disabled' : ''}><i></i>${seguro(h.nome)}${h.id === 'agua' ? '<em>Automático</em>' : ''}</button>`).join('');
}

function faixa() {
  const h = hoje(), d = dia(), dias = [-3, -2, -1, 0, 1, 2, 3].map((n) => somar(h, n));
  const calendario = `<label class="pilula${dias.includes(d) ? '' : ' ativa'}">${dias.includes(d) ? 'Datas' : curta(d)}<input type="date" value="${d}" aria-label="Escolher data"></label>`;
  return `<div class="faixa">${calendario}${dias.map((x) => `<button class="pilula${x === d ? ' ativa' : ''}${x === h ? ' hoje' : ''}" data-h="dia" data-v="${x}">${x === h ? 'Hoje' : SEMANA[data(x).getDay()]}</button>`).join('')}${calendario}</div>`;
}

function agua(d) {
  const ml = H.agua[d] || 0, m = meta(d), p = Math.floor(ml / m * 100), trava = d > hoje() ? 'disabled' : '';
  return `<section>${titulo('Consumo de água', `<span><b>${ml}</b> / <b>${m}</b> ml</span>`)}
  <div class="barra" style="--p:${Math.min(p, 100)}%"><span>${p}%</span><div><span>${p}%</span></div></div>
  <div class="goles">${[250, 500, 700].map((n) => `<button data-h="agua" data-v="${n}" ${trava}>+${n}ml</button>`).join('')}
  <button data-h="zerar" aria-label="Zerar água do dia" ${trava}>${icone('restaurar')}</button></div></section>`;
}

function estatisticas() {
  let d = [H.inicio, ...Object.keys(H.feitos), ...Object.keys(H.agua)].sort()[0];
  let seq = 0, atual = 0, melhor = 0, dias = 0, feitos = 0, todos = 0;
  for (const h = hoje(); d <= h; d = somar(d, 1)) {
    const n = total(d);
    feitos += n; todos += previstos(d).length;
    if (n) { seq++; dias++; } else if (d !== h) seq = 0;
    atual = seq; melhor = Math.max(melhor, seq);
  }
  const c = (v, t) => `<div><strong>${v}</strong><small>${t}</small></div>`;
  return `<section>${titulo('Estatísticas')}<div class="numeros">${c(atual, 'Sequência atual')}${c(melhor, 'Melhor sequência')}${c(dias, 'Dias de hábitos')}${c((todos ? Math.round(feitos / todos * 100) : 0) + '%', 'Taxa de conclusão')}</div></section>`;
}

function painel() {
  const a = ano || data(hoje()).getFullYear(), h = hoje();
  let d = `${a}-01-01`, colunas = '';
  d = somar(d, -((data(d).getDay() + 6) % 7));
  while (d <= `${a}-12-31`) {
    let casas = '', mes = '', atual = '';
    for (let i = 0; i < 7; i++, d = somar(d, 1)) {
      if (!d.startsWith(String(a))) { casas += '<span></span>'; continue; }
      if (d.endsWith('-01')) mes = data(d).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
      if (d === h) atual = 'data-hoje';
      const n = total(d), nivel = n ? Math.ceil(n / previstos(d).length * 4) : 0;
      casas += `<button class="n${nivel}" data-h="info" data-v="${d}" aria-label="${curta(d)}: ${n}"></button>`;
    }
    colunas += `<div ${atual}><small>${mes}</small>${casas}</div>`;
  }
  const seta = (n, i) => `<button class="seta" data-h="ano" data-v="${a + n}" aria-label="${n < 0 ? 'Ano anterior' : 'Próximo ano'}">${i}</button>`;
  return `<section>${titulo('Painel anual', `<span class="anos">${seta(-1, '‹')}${a}${seta(1, '›')}</span>`)}<div class="ano">${colunas}</div>
  <p>${info}</p><div class="legenda">Menos ${[0, 1, 2, 3, 4].map((n) => `<i class="n${n}"></i>`).join('')} Mais</div></section>`;
}

function gerenciar() {
  const grupo = (t, tipo) => `<section>${titulo(t, mais(tipo))}${H.itens.filter((x) => x.tipo === tipo && (tipo === 'dia' ? x.data >= hoje() : !x.fim))
    .map((x) => `<div class="linha"><span>${seguro(x.nome)}${tipo === 'dia' ? ` (${curta(x.data)})` : ''}</span><span><button class="texto" data-h="editar" data-v="${x.id}">Editar</button><button class="texto" data-h="excluir" data-v="${x.id}" aria-label="Excluir">${icone('excluir')}</button></span></div>`).join('') || '<span>Nenhum hábito. Adicione um!</span>'}</section>`;
  return `<h2>Gerenciar Hábitos</h2><section>${titulo('Meta diária de água', `<button class="texto" data-h="meta"><b class="azul">${meta(hoje())} ml</b> · Editar</button>`)}</section>` +
    grupo('Gerais', 'geral') + grupo('Dias de semana', 'semana') + grupo('Final de semana', 'fds') + grupo('Avulsos', 'dia');
}

function desenharHabitos() {
  if (sub === 'gerenciar') { $('pagina').innerHTML = gerenciar(); return; }
  const d = dia(), p = previstos(d), x = document.querySelector('.faixa')?.scrollLeft, y = document.querySelector('.ano')?.scrollLeft;
  const bloco = (t, tipo, itens) => `<section>${titulo(t, mais(tipo))}${lista(itens, d)}</section>`;
  $('pagina').innerHTML = faixa() +
    bloco('Geral', 'geral', p.filter((h) => h.tipo === 'geral')) +
    bloco(fds(d) ? 'Final de semana (sab-dom)' : 'Dias de semana (seg-sex)', fds(d) ? 'fds' : 'semana', p.filter((h) => h.tipo === 'semana' || h.tipo === 'fds')) +
    bloco(d === hoje() ? 'Hoje' : curta(d), 'dia', p.filter((h) => h.tipo === 'dia')) +
    agua(d) + '<a class="gerenciar" href="#/habitos/gerenciar">Gerenciar Hábitos</a>' + estatisticas() + painel();
  if (x != null) document.querySelector('.faixa').scrollLeft = x;
  if (y != null) document.querySelector('.ano').scrollLeft = y;
}

async function perguntar(t, valor, tipo = 'text') {
  const resposta = janela(t, `<input type="${tipo}" maxlength="60" aria-label="${t}">`, 'Salvar');
  const campo = document.querySelector('dialog input');
  campo.value = valor;
  campo.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); campo.closest('form').querySelector('[value=sim]').click(); } };
  return (await resposta) ? campo.value.trim() : '';
}

// Edição e exclusão valem de hoje em diante; o histórico fica como estava.
function encerrar(x) {
  if (x.tipo === 'dia' || x.inicio >= hoje()) H.itens = H.itens.filter((i) => i !== x);
  else x.fim = somar(hoje(), -1);
}

const ACOES_HABITOS = {
  dia: (v) => { sel = v; },
  ano: (v) => { ano = Number(v); info = ''; },
  info: (v) => { const n = total(v); info = `${curta(v)}/${v.slice(0, 4)}: ${n} ${n === 1 ? 'hábito realizado' : 'hábitos realizados'}`; },
  marcar: (id) => { const f = H.feitos[dia()] || []; H.feitos[dia()] = f.includes(id) ? f.filter((i) => i !== id) : [...f, id]; },
  agua: (n) => { H.agua[dia()] = (H.agua[dia()] || 0) + Number(n); },
  zerar: () => { delete H.agua[dia()]; },
  async novo(tipo) {
    const nome = await perguntar('Novo hábito', '');
    if (nome) H.itens.push({ id: Date.now().toString(36), nome, tipo, inicio: hoje(), ...(tipo === 'dia' && { data: sub ? hoje() : dia() }) });
  },
  async editar(id) {
    const x = H.itens.find((i) => i.id === id), nome = await perguntar('Editar hábito', x.nome);
    if (!nome || nome === x.nome) return;
    if (x.tipo === 'dia' || x.inicio >= hoje()) { x.nome = nome; return; }
    const novo = { ...x, id: Date.now().toString(36), nome, inicio: hoje() };
    encerrar(x);
    H.itens.push(novo);
    if (H.feitos[hoje()]) H.feitos[hoje()] = H.feitos[hoje()].map((i) => (i === id ? novo.id : i));
  },
  async excluir(id) {
    if (await janela('Excluir hábito?', 'O histórico dos dias anteriores é mantido.', 'Excluir')) encerrar(H.itens.find((i) => i.id === id));
  },
  async meta() {
    const ml = Math.round(Number(await perguntar('Meta de água (ml)', meta(hoje()), 'number')));
    if (ml > 0) H.metas = [...H.metas.filter((m) => m.desde < hoje()), { desde: hoje(), ml }];
  },
};

document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-h]');
  if (!b) return;
  await ACOES_HABITOS[b.dataset.h](b.dataset.v);
  try { await gravar(); } catch { janela('Erro', 'Não foi possível salvar.'); }
  desenharHabitos();
});
document.addEventListener('change', (e) => {
  if (location.hash.startsWith('#/habitos') && e.target.type === 'date' && e.target.value && !e.target.closest('dialog')) { sel = e.target.value; desenharHabitos(); }
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && location.hash.startsWith('#/habitos') && H) desenharHabitos();
});

// As faixas de dias e de meses voltam ao centro após 3s sem toque.
let esperaFaixa, tocando = false;
function agendarCentro(faixa) {
  clearTimeout(esperaFaixa);
  esperaFaixa = setTimeout(() => {
    const atual = faixa.querySelector('.hoje');
    if (tocando || !atual) return;
    const alvo = Math.round(atual.offsetLeft - (faixa.clientWidth - atual.offsetWidth) / 2);
    if (Math.abs(faixa.scrollLeft - alvo) > 2) faixa.scrollTo({ left: alvo, behavior: 'smooth' });
  }, 3000);
}
document.addEventListener('scroll', (e) => {
  if (e.target.classList?.contains('faixa')) agendarCentro(e.target);
}, true);
document.addEventListener('touchstart', () => { tocando = true; clearTimeout(esperaFaixa); }, { passive: true });
['touchend', 'touchcancel'].forEach((t) => document.addEventListener(t, () => {
  tocando = false;
  const faixa = document.querySelector('.faixa');
  if (faixa) agendarCentro(faixa);
}));
