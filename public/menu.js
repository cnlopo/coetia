const WHATSAPP = 'https://wa.me/5516999999999';

function janela(titulo, texto, confirmar) {
  return new Promise((ok) => {
    const d = document.createElement('dialog');
    d.innerHTML = `<form method="dialog"><h2>${titulo}</h2><p>${texto}</p><div>` +
      (confirmar ? `<button value="">Cancelar</button><button value="sim" class="${confirmar}">${confirmar}</button>` : '<button value="">Fechar</button>') +
      '</div></form>';
    d.addEventListener('close', () => { d.remove(); ok(d.returnValue === 'sim'); });
    document.body.append(d);
    d.showModal();
  });
}

async function fazerBackup() {
  const agora = new Date();
  const conteudo = JSON.stringify({ app: 'coetia', versao: VERSAO_DADOS, criado: agora.toISOString(),
    tema: document.documentElement.dataset.theme, dados: await Dados.tudo() });
  const nome = `coetia-backup-${agora.toLocaleDateString('sv')}.json`;
  const arquivo = new File([conteudo], nome, { type: 'application/json' });
  // No iPhone, a folha de compartilhamento permite "Salvar em Arquivos".
  if (/iPhone|iPad/.test(navigator.userAgent) && navigator.canShare?.({ files: [arquivo] })) {
    try { await navigator.share({ files: [arquivo] }); }
    catch (e) { if (e.name !== 'AbortError') throw e; }
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(arquivo);
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

function restaurar() {
  const entrada = document.createElement('input');
  entrada.type = 'file';
  entrada.accept = '.json,application/json';
  entrada.onchange = async () => {
    let b;
    try { b = JSON.parse(await entrada.files[0].text()); } catch {}
    const valido = b?.app === 'coetia' && b.versao <= VERSAO_DADOS && b.dados && typeof b.dados === 'object';
    if (!valido) return janela('Arquivo inválido', 'Este arquivo não é um backup que o Cœtia consiga abrir.');
    if (!await janela('Restaurar backup?', 'Os dados atuais serão substituídos pelos do arquivo.', 'Restaurar')) return;
    try {
      await Dados.substituir(b.dados);
      try { localStorage.setItem('tema', b.tema === 'dark' ? 'dark' : 'light'); } catch {}
      location.reload();
    } catch { janela('Erro', 'Não foi possível restaurar. Seus dados não foram alterados.'); }
  };
  entrada.click();
}

const ACOES_MENU = {
  backup: () => fazerBackup().catch(() => janela('Erro', 'Não foi possível criar o backup.')),
  restaurar,
  async excluir() {
    if (!await janela('Excluir todos os dados?', 'Esta ação não pode ser desfeita.', 'Excluir')) return;
    try { await Dados.apagar(); janela('Pronto', 'Os dados foram excluídos.'); }
    catch { janela('Erro', 'Não foi possível excluir os dados.'); }
  },
  sobre: () => janela('Equipe:', 'Breno Ninin<br>Pedro Marques<br>Rafael Lopo<br>Claude Code'),
};

function desenharMenu() {
  const item = (acao, icon, titulo, texto) => {
    const miolo = `<span class="quadro">${icone(icon)}</span><span><b>${titulo}</b><small>${texto}</small></span>`;
    return acao ? `<button class="item" data-menu="${acao}">${miolo}</button>`
      : `<a class="item" href="${WHATSAPP}" target="_blank" rel="noopener">${miolo}</a>`;
  };
  const secao = (titulo, itens) => `<section><h2>${titulo}</h2>${itens}</section>`;
  return '<h2>Acesso rápido</h2><nav class="rapido">' + `<a href="#/">${icone('inicio')}Início</a>` +
    MODULOS.map(([id, nome]) => `<a href="#/${id}">${icone(id)}${nome}</a>`).join('') + '</nav>' +
    secao('Backup e exportação',
      item('backup', 'backup', 'Backup completo', 'Salve todos os dados em um arquivo') +
      item('restaurar', 'restaurar', 'Restaurar backup', 'Restaure os dados a partir de um arquivo')) +
    secao('Gerenciamento de dados',
      item('excluir', 'excluir', 'Excluir todos os dados', 'Atenção! Esta ação não pode ser desfeita')) +
    secao('Sobre o app',
      item('', 'avaliar', 'Avaliar app', 'Envie sua opinião pelo WhatsApp') +
      item('sobre', 'sobre', 'Sobre nós', 'Conheça a equipe por trás do aplicativo'));
}

document.addEventListener('click', (e) => {
  const acao = e.target.closest('[data-menu]')?.dataset.menu;
  if (acao) ACOES_MENU[acao]();
});
