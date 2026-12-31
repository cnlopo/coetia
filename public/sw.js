// Aumente a versão a cada publicação para os celulares baixarem os arquivos novos.
const VERSAO = 'coetia-v10';
const ARQUIVOS = ['./', 'style.css', 'app.js', 'db.js', 'menu.js', 'habitos.js', 'financeiro.js',
  ...['biskit--eye', 'biskit--eye-off', 'ant-design--rise-outlined', 'ant-design--fall-outlined', 'akar-icons--chevron-down', 'akar-icons--chevron-up'].map((n) => `icons/${n}.svg`), 'icons/akar-icons--plus.svg',
  ...["akar-icons--heart", "boxicons--dollar", "ant-design--home-outlined", "kineticons--dumbbell", "fluent--clothes-hanger-16-filled", "fluent-emoji-high-contrast--running-shoe", "basil--file-upload-outline", "akar-icons--history", "akar-icons--trash-can", "akar-icons--star", "uix-solid--developer-team"].map((n) => `icons/${n}.svg`), 'manifest.webmanifest',
  'fonts/inter-500.woff2', 'fonts/inter-600.woff2',
  ...['habitos', 'financeiro', 'academia', 'estilo', 'corrida'].map((n) => `img/${n}.webp`),
  ...['icon-192', 'icon-512', 'maskable-512', 'apple-touch-icon'].map((n) => `icons/${n}.png`),
  ...["streamline-ultimate--light-mode-bright-dark-bold", "boxicons--menu-right", "ci--close-lg", "akar-icons--chevron-left"].map((n) => `icons/${n}.svg`)];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSAO)
    .then((c) => c.addAll(ARQUIVOS.map((a) => new Request(a, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((nomes) => Promise.all(nomes.filter((n) => n.startsWith('coetia-') && n !== VERSAO).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request)));
});
