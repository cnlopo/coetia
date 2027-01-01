const ICONES = {
  "ver": "biskit--eye",
  "verNao": "biskit--eye-off",
  "entrada": "ant-design--rise-outlined",
  "saida": "ant-design--fall-outlined",
  "abrir": "akar-icons--chevron-down",
  "recolher": "akar-icons--chevron-up",
  "mais": "akar-icons--plus",
  "habitos": "akar-icons--heart",
  "financeiro": "boxicons--dollar",
  "inicio": "ant-design--home-outlined",
  "academia": "kineticons--dumbbell",
  "anotacoes": "anotacoes",
  "corrida": "fluent-emoji-high-contrast--running-shoe",
  "backup": "basil--file-upload-outline",
  "restaurar": "akar-icons--history",
  "excluir": "akar-icons--trash-can",
  "avaliar": "akar-icons--star",
  "sobre": "uix-solid--developer-team",
  "tema": "streamline-ultimate--light-mode-bright-dark-bold",
  "menu": "boxicons--menu-right",
  "fechar": "ci--close-lg",
  "voltar": "akar-icons--chevron-left"
};

const MODULOS = [
  ['habitos', 'Hábitos', 'center'],
  ['financeiro', 'Financeiro', 'center'],
  ['academia', 'Academia', 'center'],
  ['corrida', 'Corrida', 'center 30%'],
  ['anotacoes', 'Anotações', 'center'],
];
const $ = (id) => document.getElementById(id);
let navegou = false;

const icone = (nome) =>
  `<span class="icone" style="--icone:url(icons/${ICONES[nome]}.svg)"></span>`;

const botao = (icone, rotulo, acao) =>
  `<button class="botao" data-acao="${acao}" aria-label="${rotulo}"><span class="icone" style="--icone:url(icons/${ICONES[icone]}.svg)"></span></button>`;

function desenhar() {
  const [rota, pagina] = location.hash.slice(2).split('/');
  const modulo = MODULOS.find(([id]) => id === rota);
  const tema = botao('tema', 'Alternar tema', 'tema');

  $('esq').innerHTML = modulo ? botao('voltar', 'Voltar', 'voltar') : tema;
  $('dir').innerHTML = rota === 'menu'
    ? botao('fechar', 'Fechar menu', 'voltar')
    : botao('menu', 'Abrir menu', 'menu');

  if (rota === 'menu') {
    $('pagina').innerHTML = desenharMenu();
  } else if (rota === 'habitos') {
    $('pagina').innerHTML = '';
    abrirHabitos(pagina);
  } else if (rota === 'financeiro') {
    $('pagina').innerHTML = '';
    abrirFinanceiro(pagina);
  } else if (rota === 'corrida') {
    $('pagina').innerHTML = '';
    abrirCorrida();
  } else if (modulo) {
    $('pagina').innerHTML = `<h2>${modulo[1]}</h2><p>Esta página chega em uma próxima entrega.</p>`;
  } else {
    $('pagina').innerHTML = '<nav class="cards">' + MODULOS.map(([id, nome, foco]) =>
      `<a class="card" href="#/${id}"><img src="img/${id}.webp" alt="" style="object-position:${foco}"><span>${nome}</span></a>`
    ).join('') + '</nav>';
  }
  window.scrollTo(0, 0);
}

function aplicarTema(tema) {
  document.documentElement.dataset.theme = tema;
  document.querySelector('meta[name="theme-color"]').content = tema === 'dark' ? '#000000' : '#FFFFFF';
}

document.addEventListener('click', (e) => {
  const acao = e.target.closest('[data-acao]')?.dataset.acao;
  if (acao === 'tema') {
    const novo = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    aplicarTema(novo);
    try { localStorage.setItem('tema', novo); } catch {}
  }
  if (acao === 'menu') location.hash = '#/menu';
  if (acao === 'voltar') {
    if (navegou) history.back();
    else location.hash = '';
  }
});

window.addEventListener('hashchange', () => { navegou = true; desenhar(); });
aplicarTema(document.documentElement.dataset.theme);
desenhar();
navigator.storage?.persist?.();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
