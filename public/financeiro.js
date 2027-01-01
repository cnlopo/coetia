const CATS = { s: ['Alimentação', 'Transporte', 'Moradia', 'Saúde', 'Lazer', 'Outros'], e: ['Salário', 'Extra', 'Outros'] };
let F, mesSel = null, fPagina = '', fab = false;
const fechadas = new Set();
const mesHoje = () => hoje().slice(0, 7);
const mesAtual = () => mesSel || mesHoje();
const somarMes = (m, n) => { const d = data(m + '-01'); d.setMonth(d.getMonth() + n); return iso(d).slice(0, 7); };
const difMes = (a, b) => (a.slice(0, 4) - b.slice(0, 4)) * 12 + (a.slice(5) - b.slice(5));
const nomeMes = (m) => { const t = data(m + '-01').toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''); return t[0].toUpperCase() + t.slice(1) + (m.slice(0, 4) === mesHoje().slice(0, 4) ? '' : '/' + m.slice(2, 4)); };
const reais = (c, inteiro) => (F.oculto ? 'R$••••' : (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', ...(inteiro && c % 100 === 0 && { minimumFractionDigits: 0 }) }).replace(/\s/g, ''));
const centavos = (t) => Math.round(Number(String(t).replace(/R\$|\s|\./g, '').replace(',', '.')) * 100) || 0;
const novoId = () => Date.now().toString(36);

// Lançamentos do mês: os avulsos mais as ocorrências das recorrências.
function doMes(m) {
  const fixos = F.rec.filter((r) => m >= r.inicio && (!r.ate || m <= r.ate) && (!r.parcelas || difMes(m, r.inicio) < r.parcelas) && !r.fora.includes(m))
    .map((r) => {
      const ultimo = new Date(m.slice(0, 4), m.slice(5), 0).getDate();
      const d = `${m}-${String(Math.min(r.dia, ultimo)).padStart(2, '0')}`;
      const n = difMes(m, r.inicio) + 1 + (r.ja || 0);
      return { id: `r:${r.id}:${m}`, t: r.t, cat: r.cat, valor: r.valor, data: d, pago: r.pagos.includes(m),
        nome: r.parcelas ? `${r.nome} (${n}/${r.parcelas + (r.ja || 0)})` : r.nome };
    });
  return [...F.lanc.filter((l) => l.data.startsWith(m)), ...fixos].map((l) => (l.t === 'e' ? { ...l, pago: l.data <= hoje() } : l));
}

async function abrirFinanceiro(pagina) {
  fPagina = pagina || ''; fab = false;
  F = await Dados.ler('financeiro') || { lanc: [], rec: [], obj: [], oculto: false };
  if (!location.hash.startsWith('#/financeiro')) return;
  desenharFinanceiro();
  const p = document.querySelector('.faixa .hoje');
  if (p) p.parentNode.scrollLeft = p.offsetLeft - (p.parentNode.clientWidth - p.offsetWidth) / 2;
}

const botaoF = (acao, v, rotulo, miolo, classe = 'texto') => `<button class="${classe}" data-f="${acao}" data-v="${v}" aria-label="${rotulo}">${miolo}</button>`;
const lixo = (acao, id) => botaoF(acao, id, 'Excluir', icone('excluir'));
const pill = (l) => `<span class="data${l.data < hoje() && !l.pago ? ' atrasada' : ''}">${l.data.slice(8)}/${l.data.slice(5, 7)}</span>`;
const texto = (l) => `<span class="nome">${reais(l.valor)} - ${seguro(l.nome)}</span>`;
function bloco(id, nome, corpo, extra = '') {
  const f = fechadas.has(id);
  return `<section>${titulo(nome, `<span class="acoes">${botaoF('recolher', id, f ? 'Mostrar' : 'Recolher', icone(f ? 'abrir' : 'recolher'), 'mais')}${extra}</span>`)}${f ? '' : corpo || '<span>Nenhum registro. Adicione um!</span>'}</section>`;
}

function desenharFinanceiro() {
  if (fPagina === 'recorrentes') {
    const grupo = (t, nome) => `<section>${titulo(nome, botaoF('novoRec', t, 'Adicionar', icone('mais'), 'mais'))}${F.rec.filter((r) => r.t === t && !r.ate && (!r.parcelas || difMes(mesHoje(), r.inicio) < r.parcelas))
      .map((r) => `<div class="linha"><span class="data">Dia ${r.dia}</span><span class="nome">${reais(r.valor)} - ${seguro(r.nome)}${r.parcelas ? ` (${r.parcelas + (r.ja || 0)}x)` : ''}</span>${botaoF('editarRec', r.id, 'Editar', 'Editar')}${lixo('excluirRec', r.id)}</div>`).join('') || '<span>Nenhum registro. Adicione um!</span>'}</section>`;
    $('pagina').innerHTML = '<h2>Entradas/saídas recorrentes</h2>' + grupo('e', 'Entradas') + grupo('s', 'Saídas');
    return;
  }
  const m = mesAtual(), itens = doMes(m), x = document.querySelector('.faixa')?.scrollLeft;
  const soma = (l) => l.reduce((a, i) => a + i.valor, 0);
  const entradas = itens.filter((l) => l.t === 'e'), saidas = itens.filter((l) => l.t === 's');
  const renda = soma(entradas.filter((l) => l.pago)), despesa = soma(saidas);
  const saldo = renda - soma(saidas.filter((l) => l.pago)), maior = Math.max(renda, despesa, 1);

  // Pendentes do mês; no mês atual entram também as atrasadas de meses anteriores.
  let pendentes = saidas.filter((l) => !l.pago);
  if (m === mesHoje()) {
    const primeiro = [...F.lanc.map((l) => l.data.slice(0, 7)), ...F.rec.map((r) => r.inicio), m].sort()[0];
    for (let a = primeiro; a < m; a = somarMes(a, 1)) pendentes.push(...doMes(a).filter((l) => l.t === 's' && !l.pago));
  }
  const porData = (a, b) => a.data.localeCompare(b.data), recentes = (a, b) => porData(b, a);
  const linhas = (l) => l.sort(recentes).map((i) => `<div class="linha">${pill(i)}${texto(i)}${lixo('excluir', i.id)}</div>`).join('');

  const meses = [-3, -2, -1, 0, 1, 2, 3].map((n) => somarMes(mesHoje(), n));
  const datas = `<label class="pilula${meses.includes(m) ? '' : ' ativa'}">${meses.includes(m) ? 'Datas' : nomeMes(m)}<input type="month" value="${m}" aria-label="Escolher mês"></label>`;
  const barra = (v, c) => `<i style="height:${Math.round(v / maior * 52)}px;background:${c}"></i>`;

  const objetivos = F.obj.map((o) => {
    const p = Math.floor(o.atual / o.alvo * 100);
    return `<div class="linha"><span class="nome">${seguro(o.nome)}</span><span><b>${reais(o.atual, 1)}</b> / <b>${reais(o.alvo, 1)}</b></span>${botaoF('mover', o.id, 'Adicionar ou retirar', icone('financeiro'))}${lixo('excluirObj', o.id)}</div>
      <div class="barra" style="--p:${Math.min(p, 100)}%"><span>${p}%</span><div><span>${p}%</span></div></div>`;
  }).join('');

  $('pagina').innerHTML = `<div class="faixa">${datas}${meses.map((i) => botaoF('mes', i, nomeMes(i), nomeMes(i), `pilula${i === m ? ' ativa' : ''}${i === mesHoje() ? ' hoje' : ''}`)).join('')}${datas}</div>
    <section class="resumo">${botaoF('ocultar', '', 'Exibir ou ocultar valores', icone(F.oculto ? 'verNao' : 'ver'))}<span>Saldo Total</span><strong>${reais(saldo)}</strong>
    <div class="comparar"><div>Renda<b class="verde">${reais(renda)}</b></div><div class="grafico">${barra(renda, '#34A853')}${barra(despesa, '#A83438')}</div><div>Despesa<b class="vermelho">${reais(despesa)}</b></div></div></section>` +
    bloco('contas', 'Contas a pagar', pendentes.sort(porData).map((i) => `<div class="linha">${botaoF('pagar', i.id, 'Marcar como paga', '', 'caixa')}${pill(i)}${texto(i)}${lixo('excluir', i.id)}</div>`).join('')) +
    bloco('obj', 'Objetivos', objetivos, botaoF('novoObj', '', 'Novo objetivo', icone('mais'), 'mais')) +
    bloco('e', 'Entradas', linhas(entradas)) + bloco('s', 'Saídas', linhas(saidas.filter((l) => l.pago))) +
    '<a class="gerenciar" href="#/financeiro/recorrentes">Entradas/saídas recorrentes</a>' +
    `<div class="fab">${fab ? botaoF('novo', 'e', 'Nova entrada', icone('entrada'), 'redondo') + botaoF('novo', 's', 'Nova saída', icone('saida'), 'redondo') : ''}${botaoF('fab', '', fab ? 'Fechar' : 'Adicionar', icone(fab ? 'fechar' : 'mais'), 'redondo')}</div>`;
  if (x != null) document.querySelector('.faixa').scrollLeft = x;
}

// Formulário com teclado numérico. Devolve null se for cancelado.
function ficha(t, rec, atual = {}) {
  return new Promise((ok) => {
    const d = document.createElement('dialog');
    d.className = 'ficha';
    let v = atual.valor ? (atual.valor / 100).toFixed(2).replace('.', ',') : '';
    d.innerHTML = `<h2>${t === 'e' ? 'Entrada' : 'Saída'}${rec ? ' recorrente' : ''}</h2>
      <label>Nome:<input name="nome" maxlength="40"></label>
      <label>Categoria:<select name="cat">${CATS[t].map((c) => `<option>${c}</option>`).join('')}</select></label>` +
      (rec ? '<label>Dia do mês:<input name="dia" type="number" min="1" max="31"></label><label>Parcelas (opcional):<input name="parcelas" type="number" min="1"></label>'
        : `<label>Data:<input name="data" type="date" value="${mesAtual() === mesHoje() ? hoje() : mesAtual() + '-01'}"></label>`) +
      `<output></output><div class="teclado">${['7', '8', '9', '4', '5', '6', '1', '2', '3', ',', '0', '⌫'].map((k) => `<button type="button">${k}</button>`).join('')}
      <button type="button" class="redondo" data-ok aria-label="Salvar">✓</button><button type="button" class="redondo" data-nao aria-label="Cancelar">✕</button></div>`;
    const campo = (n) => d.querySelector(`[name=${n}]`);
    Object.entries(atual).forEach(([k, val]) => { if (campo(k) && val) campo(k).value = val; });
    const mostrar = () => { d.querySelector('output').textContent = 'R$' + (v || '0'); };
    mostrar();
    let resposta = null;
    d.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if ('nao' in b.dataset) return d.close();
      if ('ok' in b.dataset) {
        const r = { t, nome: campo('nome').value.trim(), cat: campo('cat').value, valor: centavos(v) };
        if (rec) { r.dia = Number(campo('dia').value); r.parcelas = Number(campo('parcelas').value) || 0; } else r.data = campo('data').value;
        if (!r.nome || r.valor <= 0 || (rec ? !(r.dia >= 1 && r.dia <= 31) : !r.data)) { d.querySelector('output').textContent = 'Preencha nome, data e valor'; return; }
        resposta = r;
        return d.close();
      }
      const k = b.textContent;
      if (k === '⌫') v = v.slice(0, -1);
      else if (/^\d{0,9}(,\d{0,2})?$/.test(v + k)) v += k;
      mostrar();
    };
    d.onclose = () => { d.remove(); ok(resposta); };
    document.body.append(d);
    d.showModal();
  });
}

const novaRec = (r, extra) => ({ ...r, id: novoId(), inicio: mesHoje(), fora: [], pagos: [], ...extra });
function encerrarRec(r) {
  if (r.inicio >= mesHoje()) F.rec = F.rec.filter((i) => i !== r);
  else r.ate = somarMes(mesHoje(), -1);
}

const ACOES_F = {
  mes: (v) => { mesSel = v; },
  fab: () => { fab = !fab; },
  ocultar: () => { F.oculto = !F.oculto; },
  recolher: (v) => { if (!fechadas.delete(v)) fechadas.add(v); },
  async novo(t) {
    fab = false;
    const r = await ficha(t);
    if (r) { F.lanc.push({ ...r, id: novoId(), pago: r.data <= hoje() }); mesSel = r.data.slice(0, 7); }
  },
  async pagar(id) {
    if (!await janela('Marcar como paga?', 'A conta vai para Saídas.', 'Pago')) return;
    const [p, r, m] = id.split(':');
    if (p === 'r') F.rec.find((i) => i.id === r).pagos.push(m);
    else F.lanc.find((i) => i.id === id).pago = true;
  },
  async excluir(id) {
    const [p, r, m] = id.split(':');
    if (!await janela('Excluir lançamento?', p === 'r' ? 'Apenas o deste mês será excluído.' : 'Esta ação não pode ser desfeita.', 'Excluir')) return;
    if (p === 'r') F.rec.find((i) => i.id === r).fora.push(m);
    else F.lanc = F.lanc.filter((i) => i.id !== id);
  },
  async novoRec(t) { const r = await ficha(t, true); if (r) F.rec.push(novaRec(r)); },
  async editarRec(id) {
    const x = F.rec.find((i) => i.id === id), passados = Math.max(0, difMes(mesHoje(), x.inicio));
    const r = await ficha(x.t, true, { ...x, parcelas: x.parcelas ? x.parcelas + (x.ja || 0) : '' });
    if (!r) return;
    const ja = (x.ja || 0) + passados;
    const novo = novaRec(r, { parcelas: r.parcelas ? Math.max(1, r.parcelas - ja) : 0, ja: r.parcelas ? ja : 0,
      pagos: x.pagos.filter((m) => m >= mesHoje()), fora: x.fora.filter((m) => m >= mesHoje()) });
    encerrarRec(x);
    F.rec.push(novo);
  },
  async excluirRec(id) {
    if (await janela('Excluir recorrência?', 'Vale deste mês em diante.', 'Excluir')) encerrarRec(F.rec.find((i) => i.id === id));
  },
  async novoObj() {
    const nome = await perguntar('Nome do objetivo', '');
    if (!nome) return;
    const alvo = centavos(await perguntar('Valor do objetivo (R$)', ''));
    if (alvo > 0) F.obj.push({ id: novoId(), nome, alvo, atual: 0 });
  },
  async mover(id) {
    const o = F.obj.find((i) => i.id === id);
    const v = centavos(await perguntar('Valor a adicionar (use - para retirar)', ''));
    o.atual = Math.max(0, o.atual + v);
  },
  async excluirObj(id) {
    if (await janela('Excluir objetivo?', 'Esta ação não pode ser desfeita.', 'Excluir')) F.obj = F.obj.filter((i) => i.id !== id);
  },
};

document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-f]');
  if (!b) return;
  await ACOES_F[b.dataset.f](b.dataset.v);
  try { await Dados.salvar('financeiro', F); } catch { janela('Erro', 'Não foi possível salvar.'); }
  desenharFinanceiro();
});
document.addEventListener('change', (e) => {
  if (location.hash.startsWith('#/financeiro') && e.target.type === 'month' && e.target.value) { mesSel = e.target.value; desenharFinanceiro(); }
});
