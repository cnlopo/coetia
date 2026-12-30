# Cœtia: requisitos gerais

## Produto
- App de organização pessoal: hábitos, financeiro, academia/calistenia, estilo e corrida, com espaço para novas páginas.
- Uso apenas por conhecidos, sem lojas de aplicativos e sem custo de hospedagem.

## Plataforma
- PWA instalável, código no GitHub, publicação no Cloudflare Pages.
- Usa HTML, CSS e JavaScript puro, sem etapa de build.
- Alvos: Galaxy S24 ou mais novo e iPhone 14 ou mais novo. Sem tablets e dobráveis.
- Larguras suportadas: 360 a 440px. Somente retrato.

## Offline e dados
- Funciona sem internet depois da primeira abertura (service worker). Fontes, ícones e imagens ficam no próprio app.
- Dados salvos no celular (IndexedDB), com versão do formato para backups antigos continuarem abrindo.
- Exportar e importar todos os dados em um arquivo.
- Sem servidor, contas ou notificações.

## Navegação
- Página inicial com cards para os módulos.
- Menu é uma página separada, aberta pelo ícone da direita e fechada pelo X.
- Cada página tem um único scroll. Páginas de módulo têm seta de voltar.
- Voltar do Android retorna à tela anterior.
- Atualizações do app nunca apagam os dados.

## Tema
- Claro por padrão. Ícone de troca na inicial e no menu. A escolha é salva.

## Entregas
1. Página inicial, tema, navegação e instalação
2. Menu, armazenamento e backup (antes de qualquer módulo salvar dados)
3. Um módulo por vez (ordem a definir)

## Menu: pontos para a entrega 2
- Conteúdo: acesso rápido, backup, restauração, excluir dados, rever dicas, sobre.
- "Avaliar app" abre uma mensagem no WhatsApp: https://wa.me/5516999999999 (conferir o número antes de publicar).
- Definir o que são as dicas/tours e o conteúdo de "Sobre nós".
- "Excluir todos os dados" precisa de confirmação.
- "Restaurar backup": texto sugerido "Restaure os dados a partir de um arquivo".
- O menu aberto mostra X no modo claro e no escuro (o print escuro mostra o ícone de menu).
