let C, mesC = null;
const num = (n, casas = 1) => n.toLocaleString('pt-BR', { maximumFractionDigits: casas });
const tempo = (s) => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, dd = (n) => String(n).padStart(2, '0'); return h ? `${h}:${dd(m)}:${dd(s % 60)}` : `${m}:${dd(s % 60)}`; };
const ritmo = (r) => r.seg / r.km;

async function abrirCorrida() {
  C = await Dados.ler('corrida') || { lista: [] };
  if (!location.hash.startsWith('#/corrida')) return;
  desenharCorrida();
  const p = document.querySelector('.faixa .hoje');
  if (p) p.parentNode.scrollLeft = p.offsetLeft - (p.parentNode.clientWidth - p.offsetWidth) / 2;
}

// Só valem tempos informados no cadastro (ou corridas com exatamente a marca).
const marca5 = (r) => r.t5 || (r.km === 5 ? r.seg : 0);
const marca10 = (r) => r.t10 || (r.km === 10 ? r.seg : 0);
const marca12 = (r) => r.d12 || (r.seg === 720 ? r.km : 0);
function recordes() {
  const marcas = (f) => C.lista.map(f).filter(Boolean);
  const cartao = (nome, valor, p) => `<div><small>${nome}</small><strong>${valor || '–'}</strong><small>${valor ? tempo(p) + '/km' : 'sem registro'}</small></div>`;
  const t5 = Math.min(...marcas(marca5)), t10 = Math.min(...marcas(marca10)), d12 = Math.max(...marcas(marca12));
  return cartao('5 km', isFinite(t5) && tempo(t5), t5 / 5) +
    cartao('10 km', isFinite(t10) && tempo(t10), t10 / 10) +
    cartao('12 min', isFinite(d12) && num(d12, 2) + ' km', 720 / d12);
}

function desenharCorrida() {
  const m = mesC || mesHoje(), x = document.querySelector('.faixa')?.scrollLeft;
  const doMesC = C.lista.filter((r) => r.data.startsWith(m)).sort((a, b) => (b.data + b.hora).localeCompare(a.data + a.hora));
  const porMes = {};
  C.lista.forEach((r) => { const k = r.data.slice(0, 7); porMes[k] = (porMes[k] || 0) + r.km; });
  const km = porMes[m] || 0, seg = doMesC.reduce((a, r) => a + r.seg, 0);
  const rec = Object.entries(porMes).sort((a, b) => b[1] - a[1])[0];
  const pct = rec ? Math.round(km / rec[1] * 100) : 0;

  const meses = [-3, -2, -1, 0, 1, 2, 3].map((n) => somarMes(mesHoje(), n));
  const datas = `<label class="pilula${meses.includes(m) ? '' : ' ativa'}">${meses.includes(m) ? 'Datas' : nomeMes(m)}<input type="month" value="${m}" aria-label="Escolher mês"></label>`;
  const pilulas = meses.map((i) => `<button class="pilula${i === m ? ' ativa' : ''}${i === mesHoje() ? ' hoje' : ''}" data-c="mes" data-v="${i}">${nomeMes(i)}</button>`).join('');

  const cartoes = doMesC.map((r) => `<section>${titulo(`<span class="azul">${seguro(r.nome)}</span>`, `<button class="texto" data-c="excluir" data-v="${r.id}" aria-label="Excluir">${icone('excluir')}</button>`)}
    <small class="local">${r.data.slice(8)}/${r.data.slice(5, 7)} às ${r.hora} • ${seguro(r.cidade)}${r.uf ? ', ' + seguro(r.uf) : ''}</small>
    <div class="dados">${[['Distância', num(r.km, 2) + ' km'], ['Duração', tempo(r.seg)], ['Ritmo médio', tempo(ritmo(r)) + ' /km'], ['Calorias', r.kcal ? r.kcal + ' kcal' : '–']]
      .map(([t, v]) => `<div><small>${t}</small><b>${v}</b></div>`).join('')}</div></section>`).join('');

  $('pagina').innerHTML = `<div class="faixa">${datas}${pilulas}${datas}</div>
    <section class="painel-corrida"><div class="total"><span>${m === mesHoje() ? 'Este mês' : nomeMes(m)}</span><strong>${num(km)} <em>km</em></strong>
    <small class="local">${doMesC.length} ${doMesC.length === 1 ? 'corrida' : 'corridas'} • ${tempo(seg)} em movimento</small></div>
    <div class="barra" style="--p:${Math.min(pct, 100)}%"><span>${pct}%</span><div><span>${pct}%</span></div></div>
    <small class="local">${rec ? `Recorde mensal: <b class="azul">${num(rec[1])} km</b> (${nomeMes(rec[0])})` : 'Registre sua primeira corrida!'}</small>
    <h2>Recordes gerais</h2><div class="recordes">${recordes()}</div></section>
    <button class="gerenciar" data-c="novo">Adicionar registro</button>` +
    (cartoes || '<section><span>Nenhum registro. Adicione um!</span></section>');
  if (x != null) document.querySelector('.faixa').scrollLeft = x;
}

function fichaCorrida() {
  return new Promise((ok) => {
    const d = document.createElement('dialog');
    d.className = 'ficha';
    const ultima = C.lista.at(-1) || {};
    const campo = (rotulo, nome, extra) => `<label>${rotulo}:<input name="${nome}" aria-label="${rotulo}" ${extra}></label>`;
    d.innerHTML = `<h2>Nova corrida</h2><form>${campo('Nome', 'nome', 'maxlength="40" required')}
      <div class="par">${campo('Data', 'data', `type="date" value="${hoje()}" required`)}${campo('Hora', 'hora', `type="time" value="${new Date().toTimeString().slice(0, 5)}" required`)}</div>
      <div class="par">${campo('Cidade', 'cidade', 'maxlength="40" required')}${campo('UF', 'uf', 'maxlength="2" autocapitalize="characters"')}</div>
      ${campo('Distância (km)', 'km', 'inputmode="decimal" required')}
      <div class="trio">${campo('h', 'h', 'type="number" min="0"')}${campo('min', 'min', 'type="number" min="0" max="59"')}${campo('s', 's', 'type="number" min="0" max="59"')}</div>
      ${campo('Calorias', 'kcal', 'type="number" min="0"')}
      <details class="rec"><summary>Registrar recorde (opcional)</summary>
        ${['5', '10'].map((k) => `<div class="marca" data-marca="${k}"><span>${k} km</span><input name="m${k}" type="number" min="0" placeholder="min" aria-label="Minutos nos ${k} km"><input name="s${k}" type="number" min="0" max="59" placeholder="seg" aria-label="Segundos nos ${k} km"></div>`).join('')}
        <div class="marca" data-marca="12"><span>12 min</span><input name="d12" inputmode="decimal" placeholder="distância em km" aria-label="Distância em 12 minutos"></div>
      </details><output class="local"></output>
      <div class="botoes"><button type="button">Cancelar</button><button class="Salvar">Salvar</button></div></form>`;
    const f = d.querySelector('form'), v = (n) => f.elements[n].value.trim();
    f.elements.cidade.value = ultima.cidade || '';
    f.elements.uf.value = ultima.uf || '';
    const ler = () => ({ km: Number(v('km').replace(',', '.')), seg: v('h') * 3600 + v('min') * 60 + Number(v('s')) });
    const previa = () => { const r = ler(); d.querySelector('output').classList.remove('erro'); d.querySelector('output').textContent = r.km > 0 && r.seg > 0 ? `Ritmo médio: ${tempo(ritmo(r))} /km` : 'Ritmo médio: –'; };
    previa();
    const ajustar = () => {
      previa();
      const r = ler(), serve = { 5: r.km >= 5, 10: r.km >= 10, 12: r.seg >= 720 };
      d.querySelectorAll('[data-marca]').forEach((m) => { m.hidden = !serve[m.dataset.marca]; });
      d.querySelector('.rec').hidden = !(serve[5] || serve[12]);
    };
    ajustar();
    f.oninput = ajustar;
    let resposta = null;
    f.onsubmit = (e) => {
      e.preventDefault();
      const r = ler();
      if (!(r.km > 0 && r.seg > 0)) { d.querySelector('output').textContent = 'Informe distância e duração'; d.querySelector('output').classList.add('erro'); return; }
      const visivel = (k) => !d.querySelector(`[data-marca="${k}"]`).hidden;
      const t5 = visivel(5) ? v('m5') * 60 + Number(v('s5')) : 0, t10 = visivel(10) ? v('m10') * 60 + Number(v('s10')) : 0;
      const d12 = visivel(12) ? Number(v('d12').replace(',', '.')) || 0 : 0;
      const erro = (t5 && (r.km < 5 || t5 > r.seg)) ? 'Confira o tempo dos 5 km'
        : (t10 && (r.km < 10 || t10 > r.seg)) ? 'Confira o tempo dos 10 km'
        : (d12 && (r.seg < 720 || d12 < 0 || d12 > r.km)) ? 'Confira a distância em 12 min' : '';
      if (erro) { d.querySelector('output').textContent = erro; d.querySelector('output').classList.add('erro'); d.querySelector('output').scrollIntoView({ block: 'center' }); return; }
      resposta = { ...r, t5, t10, d12, id: novoId(), nome: v('nome'), data: v('data'), hora: v('hora'), cidade: v('cidade'), uf: v('uf').toUpperCase(), kcal: Number(v('kcal')) || 0 };
      d.close();
    };
    f.querySelector('[type=button]').onclick = () => d.close();
    d.onclose = () => { d.remove(); ok(resposta); };
    document.body.append(d);
    d.showModal();
  });
}

const ACOES_C = {
  mes: (v) => { mesC = v; },
  async novo() { const r = await fichaCorrida(); if (r) { C.lista.push(r); mesC = r.data.slice(0, 7); } },
  async excluir(id) { if (await janela('Excluir corrida?', 'Esta ação não pode ser desfeita.', 'Excluir')) C.lista = C.lista.filter((r) => r.id !== id); },
};

document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-c]');
  if (!b) return;
  await ACOES_C[b.dataset.c](b.dataset.v);
  try { await Dados.salvar('corrida', C); } catch { janela('Erro', 'Não foi possível salvar.'); }
  desenharCorrida();
});
document.addEventListener('change', (e) => {
  if (location.hash.startsWith('#/corrida') && e.target.type === 'month' && e.target.value) { mesC = e.target.value; desenharCorrida(); }
});
