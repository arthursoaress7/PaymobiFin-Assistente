// Histórico: o registro do Fôlego fechado no RD, no formato do painel do ER. Rodar com: node --test
// Aqui só a conta. O registro lido pelo painel do ER é conferido em painel-rd-colunas.test.mjs. Só dados fictícios.
import test from 'node:test';
import assert from 'node:assert/strict';
import { funcoesDoScript } from './apoio.mjs';

const { rnHistorico: H, rnAcordo: R } = funcoesDoScript('rnHistorico', 'rnAcordo');
const DIA = 24 * 3600 * 1000, AGORA = new Date(2027, 0, 15, 10).getTime(), CPF = '123.456.789-09';
const folego = v => ({ mod: 'folego', res: 'fechou', tx: {}, plano: [], total: 10, limite: 20, pagamento: { pix: 'chave-ficticia' },
  v: { proposta: '10101', nome: 'Cliente Exemplo A', cpf: CPF, contato: '11 90000-0001', imei: '000000000000000', parcela_negociada: '4', valor_total_juros: '300,00', valor_pago_parcial: '100,00', valor_restante: '200,00',
    data_pagamento: '2027-01-15', data_restante: '2027-01-25', tratamento: '', incluir_ted: false, data_acordo: '2027-01-15', data_escolhida: '2027-01-15', aceita_data_entrada: '2027-01-15', paga_data: '', pix_enviado: '', ...v } });
const conteudo = v => { const a = folego(v); return H.conteudo(a, R.montarParcelas(a).linhas); };
const eu = extra => ({ agora: AGORA, por: 'u1', porNome: 'Atendente Exemplo', sorte: 'abcdef', ...extra });
// registro de outra pessoa, para a mesma proposta
const outro = x => ({ id: 'ac-outro', tipo: 'renegociacao', modalidade: 'entrada', status: 'pendente', cliente: { nome: 'Cliente Exemplo A', proposta: '10101', contato: '' }, valores: { proposta: '10101', aceita_valor_parcela: '99,00' },
  textos: { pedido: 'Pedido anterior', acordo: '', parcela: '' }, plano: [], obs: 'Observação exemplo', criadoEm: AGORA - 2 * DIA, criadoPor: 'u2', criadoPorNome: 'Outra Pessoa', atualizadoEm: AGORA - DIA, atualizadoPor: 'u2', atualizadoPorNome: 'Outra Pessoa', rev: 1, revisoes: [], ...x });
const base = (...itens) => ({ versao: 1, itens });

test('o que é gravado: campos do Fôlego, sem CPF, sem vazios e sem o que é só do RD ou da Renegociação', () => {
  const c = conteudo();
  assert.deepEqual(c, { tipo: 'renegociacao', modalidade: 'folego', status: 'realizado', cliente: { nome: 'Cliente Exemplo A', proposta: '10101', contato: '(11) 900000001' },
    valores: { proposta: '10101', nome: 'Cliente Exemplo A', contato: '11 90000-0001', imei: '000000000000000', parcela_negociada: '4', valor_total_juros: '300,00', valor_pago_parcial: '100,00', valor_restante: '200,00', data_pagamento: '2027-01-15', data_restante: '2027-01-25' },
    textos: { pedido: 'Campanha do Fôlego: Cliente fechou acordo para pagar R$ 100,00 no dia 15/01/2027 e o restante no valor de R$ 200,00 no dia 25/01/2027', acordo: 'Prosseguimos com o acordo de R$ 100,00 no dia 15/01/2027 e o restante no valor de R$ 200,00 no dia 25/01/2027', parcela: '' },
    plano: [{ acao: 'Pagamento Parcela 01/02', valor: 10000, pago: 'R$ 100,00', venc: '2027-01-15', situacao: 'Efetivado (Entrada)', baixa: '', quebra: '' }, { acao: 'Pagamento Parcela 02/02', valor: 20000, pago: 'N/A', venc: '2027-01-25', situacao: 'Em Aberto', baixa: '', quebra: '' }] });
  const tudo = JSON.stringify(H.juntar(null, conteudo({ obs_reneg: 'x'.repeat(900) }), eu()));
  for (const x of [CPF, CPF.replace(/\D/g, '')]) assert.equal(tudo.includes(x), false);
  assert.equal(JSON.parse(tudo).base.itens[0].valores.obs_reneg.length, 600);
});

test('texto escrito pela pessoa e linha com valor inválido', () => {
  const a = folego(); a.tx = { acordo: 'Combinado por telefone' };
  const c = H.conteudo(a, [{ ...R.montarParcelas(a).linhas[0], ruim: 'abc' }]);
  assert.deepEqual([c.textos.acordo, c.plano[0].ruim, 'ruim' in c.plano[0]], ['Combinado por telefone', undefined, false]);
});

test('registro novo: entra no fim, sem mexer nos outros', () => {
  const vazio = H.juntar(null, conteudo(), eu()), r = vazio.base.itens[0];
  assert.deepEqual([vazio.situacao, vazio.base.versao, vazio.id, vazio.rev], ['novo', 1, r.id, 1]);
  assert.match(r.id, /^ac[a-z0-9]+abcdef$/);
  assert.deepEqual([r.obs, r.criadoEm, r.criadoPor, r.criadoPorNome, r.atualizadoEm, r.atualizadoPor, r.atualizadoPorNome, r.revisoes], ['', AGORA, 'u1', 'Atendente Exemplo', AGORA, 'u1', 'Atendente Exemplo', []]);
  const antes = { ...base(outro({ id: 'x', cliente: { nome: 'Cliente Exemplo B', proposta: '10202', contato: '' } }), { estranho: true }), outraChave: 1 }, foto = structuredClone(antes), depois = H.juntar(antes, conteudo(), eu());
  assert.equal(depois.situacao, 'novo'); assert.deepEqual(antes, foto);   // não altera o que recebeu
  assert.deepEqual([depois.base.itens.slice(0, 2), depois.base.outraChave, depois.base.itens.length], [foto.itens, 1, 3]);
});

test('copiar de novo sem mudar nada não duplica; mudou, atualiza o próprio registro com revisão', () => {
  const um = H.juntar(null, conteudo(), eu()), meu = { id: um.id, rev: um.rev };
  assert.deepEqual(H.juntar(um.base, conteudo(), eu({ meu })), { situacao: 'igual', id: um.id, rev: 1 });
  const dois = H.juntar(um.base, conteudo({ valor_total_juros: '320,00', valor_restante: '220,00', regua: 'SIM' }), eu({ meu, agora: AGORA + 60000 })), r = dois.base.itens[0];
  assert.deepEqual([dois.situacao, dois.base.itens.length, r.id, r.rev, dois.rev, r.criadoEm, r.atualizadoEm], ['atualizado', 1, um.id, 2, 2, AGORA, AGORA + 60000]);
  assert.deepEqual([r.revisoes.length, r.revisoes[0].motivo, r.revisoes[0].porNome], [1, 'Atualizado pelo Parcela Já (RD)', 'Atendente Exemplo']);
  const m = Object.fromEntries(r.revisoes[0].mudancas.map(x => [x.campo, [x.de, x.para]]));
  assert.deepEqual([m['Valor total com juros'], m['Valor restante'], m['Procedimento na régua'], m['Parcelas da renegociação']], [['300,00', '320,00'], ['200,00', '220,00'], ['', 'SIM'], ['2 linha(s)', '2 linha(s)']]);
});

test('proposta que já está no histórico: pergunta e faz o que a pessoa escolheu', () => {
  const antes = base(outro({ id: 'ac-velho', atualizadoEm: AGORA - 5 * DIA }), outro()), p = H.juntar(antes, conteudo(), eu());
  assert.deepEqual([p.situacao, p.existente.id, p.base], ['perguntar', 'ac-outro', undefined]);   // o mais recente
  const at = H.juntar(antes, conteudo(), eu({ escolha: { fazer: 'atualizar', id: 'ac-outro', rev: 1 } })), r = at.base.itens[1];
  assert.deepEqual([at.situacao, at.base.itens[0], r.rev, r.status, r.modalidade, r.obs, r.criadoPorNome, r.atualizadoPorNome], ['atualizado', antes.itens[0], 2, 'realizado', 'folego', 'Observação exemplo', 'Outra Pessoa', 'Atendente Exemplo']);
  assert.equal(r.valores.aceita_valor_parcela, '99,00');   // campo que o Fôlego não preenche continua
  const m = Object.fromEntries(r.revisoes[0].mudancas.map(x => [x.campo, [x.de, x.para]]));
  assert.deepEqual([m['Situação'], m['Pedido do cliente'][0]], [['Solicitação pendente', 'Acordo realizado'], 'Pedido anterior']);
  const novo = H.juntar(antes, conteudo(), eu({ escolha: { fazer: 'novo', id: 'ac-outro', rev: 1 } }));
  assert.deepEqual([novo.situacao, novo.base.itens.length, novo.base.itens.slice(0, 2)], ['novo', 3, antes.itens]);
});

test('alguém mexeu no registro: volta a perguntar, mesmo sendo o deste acordo', () => {
  const um = H.juntar(null, conteudo(), eu()), meu = { id: um.id, rev: 1 }, mexido = base({ ...um.base.itens[0], status: 'finalizado', rev: 2, atualizadoPorNome: 'Outra Pessoa' });
  assert.equal(H.juntar(mexido, conteudo(), eu({ meu })).situacao, 'perguntar');
  assert.equal(H.juntar(mexido, conteudo(), eu({ meu, escolha: { fazer: 'atualizar', id: um.id, rev: 1 } })).situacao, 'perguntar');   // mudou enquanto a pergunta estava na tela
  assert.equal(H.juntar(mexido, conteudo(), eu({ meu, escolha: { fazer: 'atualizar', id: um.id, rev: 2 } })).base.itens[0].status, 'realizado');
});

test('prazo do histórico: 30 dias; o Fôlego, 60', () => {
  const x = (modalidade, dias) => H.juntar(base(outro({ modalidade, atualizadoEm: AGORA - dias * DIA })), conteudo(), eu()).situacao;
  assert.deepEqual([x('entrada', 29), x('entrada', 31), x('folego', 31), x('folego', 59), x('folego', 61)], ['perguntar', 'novo', 'perguntar', 'perguntar', 'novo']);
});

test('anulado, com mais de 30 dias ou de outra proposta: não conta', () => {
  for (const x of [outro({ status: 'anulado' }), outro({ atualizadoEm: AGORA - 31 * DIA }), outro({ cliente: { nome: 'Cliente Exemplo A', proposta: '101', contato: '' } })]) assert.equal(H.juntar(base(x), conteudo(), eu()).situacao, 'novo');
});

test('salvo por versão mais nova ou em formato desconhecido: não escreve', () => {
  assert.deepEqual(H.juntar({ versao: 2, itens: [] }, conteudo(), eu()), { situacao: 'versao' });
  for (const x of [{ versao: 1 }, { versao: 1, itens: 'x' }, []]) assert.deepEqual(H.juntar(x, conteudo(), eu()), { situacao: 'erro' });
});
