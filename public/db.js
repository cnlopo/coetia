// Armazenamento de todos os módulos (IndexedDB, pares chave/valor).
const VERSAO_DADOS = 1;
const abrirBanco = () => new Promise((ok, erro) => {
  const r = indexedDB.open('coetia', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('dados');
  r.onsuccess = () => ok(r.result);
  r.onerror = () => erro(r.error);
});
async function transacao(modo, acao) {
  const banco = await abrirBanco();
  return new Promise((ok, erro) => {
    const t = banco.transaction('dados', modo);
    const resultado = acao(t.objectStore('dados'));
    t.oncomplete = () => { banco.close(); ok(resultado); };
    t.onerror = t.onabort = () => { banco.close(); erro(t.error); };
  });
}
const Dados = {
  async ler(chave) { return (await transacao('readonly', (s) => s.get(chave))).result; },
  salvar: (chave, valor) => transacao('readwrite', (s) => { s.put(valor, chave); }),
  async tudo() {
    const r = await transacao('readonly', (s) => ({ k: s.getAllKeys(), v: s.getAll() }));
    return Object.fromEntries(r.k.result.map((k, i) => [k, r.v.result[i]]));
  },
  substituir: (objeto) => transacao('readwrite', (s) => {
    s.clear();
    Object.entries(objeto).forEach(([k, v]) => s.put(v, k));
  }),
  apagar: () => transacao('readwrite', (s) => { s.clear(); }),
};
