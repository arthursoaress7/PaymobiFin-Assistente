// Leitura da conversa pelo painel no RD: troca de conversa, telefone, CPF e proposta sugeridos. Rodar com: node --test
// Só dados fictícios.
import test from 'node:test';
import assert from 'node:assert/strict';
import { funcoesDoScript } from './apoio.mjs';

const R = funcoesDoScript('rnConversaNova', 'rnConversaPasso', 'rnConversaClique', 'rnConversaSugestao', 'rnConversaTelefone', 'rnConversaFim8', 'cpfDe', 'propostaDe');
const sugerir = (textos, fone = '') => R.rnConversaSugestao([].concat(textos).map(texto => ({ texto })), R.rnConversaFim8(fone), R.cpfDe, R.propostaDe);

test('CPF com e sem pontuação', () => {
  for (const t of ['É 123.456.789-09.', '12345678909', 'cpf 123 456 789 09', 'meu CPF:12345678909 obrigado']) assert.deepEqual(sugerir(t).cpf.replace(/\D/g, ''), '12345678909', t);
});

test('CPF inválido e conversa sem dados não sugerem nada', () => {
  for (const t of ['123.456.789-00', '111.111.111-11', 'Bom dia, preciso de ajuda.', '', '34191.79001 01043.510047 91020.150008 5 91070026000']) assert.deepEqual(sugerir(t), { cpf: '', cpfs: 0, proposta: '' }, t);
});

test('telefone que parece CPF: o da própria conversa nunca é sugerido', () => {
  assert.equal(sugerir('(11) 90000-0000').cpf, '');
  // 11 90000-0083 passa na conta dos dígitos verificadores
  assert.equal(sugerir('me chama no 11900000083', '5511900000083').cpf, '');
  assert.equal(sugerir(['me chama no 11900000083', 'cpf 123.456.789-09'], '5511900000083').cpf, '123.456.789-09');
});

test('mais de um CPF: sugere o primeiro e conta os diferentes', () => {
  const s = sugerir(['123.456.789-09', 'o da minha mãe é 111.444.777-35', 'repetindo: 12345678909']);
  assert.deepEqual([s.cpf, s.cpfs], ['123.456.789-09', 2]);
});

test('proposta citada', () => {
  assert.equal(sugerir('proposta nº 10101').proposta, '10101');
  assert.equal(sugerir('quero uma proposta melhor').proposta, '');
});

test('telefone no formato da planilha; fora do padrão, avisa', () => {
  assert.deepEqual(R.rnConversaTelefone('5511900000000'), { texto: '(11) 900000000', ok: true });
  assert.deepEqual(R.rnConversaTelefone('+55 (11) 90000-0000'), { texto: '(11) 900000000', ok: true });
  assert.deepEqual(R.rnConversaTelefone('553180000000'), { texto: '(31) 80000000', ok: false }); // sem o 9
  assert.deepEqual(R.rnConversaTelefone(''), { texto: '', ok: false });
});

/* ---- troca de conversa ---- */
const A = { nome: 'contato a', tel: '5511900000001' }, B = { nome: 'contato b', tel: '5511900000002' }, C = { nome: 'contato c', tel: '5511900000003' };
const cartoes = (...textos) => textos.map(texto => ({ ref: {}, texto }));
function cena() {
  const s = R.rnConversaNova(); let agora = 0;
  const tela = { nome: '', tels: [], cards: [] };
  const passar = (ms = 700) => { agora += ms; return R.rnConversaPasso(s, { ...tela, agora, estavel: 700, espera: 5000 }); };
  const assentar = () => { const t = { mudou: false, telefone: false, mensagens: false }; for (let i = 0; i < 4; i++) { const ev = passar(); for (const k in t) t[k] ||= ev[k]; } return t; };
  return { s, tela, passar, assentar, clicar: x => R.rnConversaClique(s, x.nome, tela) };
}

test('abre a conversa: lê o nome, o telefone e as mensagens', () => {
  const c = cena(); Object.assign(c.tela, { nome: A.nome, tels: [A.tel], cards: cartoes('a1') });
  assert.deepEqual(c.assentar(), { mudou: true, telefone: true, mensagens: true });
  assert.equal(c.s.atual.tel, A.tel);
});

test('nome novo com telefone e mensagens da conversa anterior: nada é aceito', () => {
  const c = cena(); Object.assign(c.tela, { nome: A.nome, tels: [A.tel], cards: cartoes('a1') }); c.assentar();
  c.clicar(B); c.tela.nome = B.nome;
  assert.deepEqual(c.assentar(), { mudou: true, telefone: false, mensagens: false });
  for (let i = 0; i < 6; i++) c.passar();
  assert.deepEqual([c.s.atual.tel, c.s.atual.duvida, c.s.atual.lidas], ['', true, null]);
  Object.assign(c.tela, { tels: [B.tel], cards: cartoes('b1') });
  assert.deepEqual(c.assentar(), { mudou: false, telefone: true, mensagens: true });
  assert.deepEqual([c.s.atual.tel, c.s.atual.duvida], [B.tel, false]);
});

test('mensagem nova na mesma conversa é lida, sem limpar', () => {
  const c = cena(); Object.assign(c.tela, { nome: A.nome, tels: [A.tel], cards: cartoes('a1') }); c.assentar();
  c.tela.cards = [...c.tela.cards, ...cartoes('a2')];
  assert.deepEqual(c.assentar(), { mudou: false, telefone: false, mensagens: true });
});

test('troca antes de ler: o que era da conversa do meio não passa para a seguinte', () => {
  const c = cena(); Object.assign(c.tela, { nome: A.nome, tels: [A.tel], cards: cartoes('a1') }); c.assentar();
  c.clicar(B); Object.assign(c.tela, { nome: B.nome, tels: [B.tel], cards: cartoes('b1') }); // sem nenhum passo aqui
  c.clicar(C); c.tela.nome = C.nome;
  const ev = c.assentar();
  assert.deepEqual([ev.mudou, ev.telefone, ev.mensagens, c.s.atual.nome], [true, false, false, C.nome]);
  // mesmo caso sem clique, percebido só pela leitura
  const d = cena(); Object.assign(d.tela, { nome: B.nome, tels: [], cards: cartoes('b1') }); d.passar(100);
  d.tela.nome = C.nome; assert.equal(d.assentar().mensagens, false);
});

test('dois contatos com o mesmo nome: o telefone separa', () => {
  const c = cena(); Object.assign(c.tela, { nome: A.nome, tels: [A.tel], cards: cartoes('a1') }); c.assentar();
  c.tela.tels = [B.tel];
  const ev = c.assentar();
  assert.deepEqual([ev.mudou, ev.telefone, ev.mensagens], [true, true, false]); // as mensagens ainda são do outro
  c.tela.cards = cartoes('b1'); assert.equal(c.assentar().mensagens, true);
});

test('voltar à conversa anterior aceita o que é dela', () => {
  const c = cena(), a1 = cartoes('a1'); Object.assign(c.tela, { nome: A.nome, tels: [A.tel], cards: a1 }); c.assentar();
  c.clicar(B); Object.assign(c.tela, { nome: B.nome, tels: [B.tel], cards: cartoes('b1') }); c.assentar();
  c.clicar(A); Object.assign(c.tela, { nome: A.nome, tels: [A.tel], cards: a1 });
  assert.deepEqual(c.assentar(), { mudou: true, telefone: true, mensagens: true });
});

test('mensagens trocadas antes do nome não são lidas como da conversa atual', () => {
  const c = cena(); Object.assign(c.tela, { nome: A.nome, tels: [A.tel], cards: cartoes('a1') }); c.assentar();
  c.tela.cards = cartoes('b1');
  assert.equal(c.assentar().mensagens, false);
  Object.assign(c.tela, { nome: B.nome, tels: [B.tel] });
  assert.deepEqual(c.assentar(), { mudou: true, telefone: true, mensagens: true });
});
