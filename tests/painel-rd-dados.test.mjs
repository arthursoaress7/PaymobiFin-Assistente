// Painel Parcela Já: o que é enviado ao ER e como as respostas são organizadas. Só dados fictícios. Rodar com: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { funcoesDoScript } from './apoio.mjs';

const { rnDadosTermo, rnDadosErro, rnDadosPropostas, cpfValido } = funcoesDoScript('rnDadosTermo', 'rnDadosErro', 'rnDadosPropostas', 'cpfValido');
const termo = (tipo, valor, fones = []) => rnDadosTermo(tipo, valor, fones, cpfValido);

test('termo aceito em cada tipo de busca', () => {
  assert.deepEqual(termo('CPF', '123.456.789-09'), { termo: '12345678909', erro: '' });
  assert.deepEqual(termo('Proposta', ' 10101 '), { termo: '10101', erro: '' });
  assert.deepEqual(termo('Nome', '  Cliente   Exemplo '), { termo: 'Cliente Exemplo', erro: '' });
  assert.equal(termo('Nome', 'Zoé').erro, '');
});

test('dado incompleto ou trocado não é enviado', () => {
  for (const [tipo, valor, erro] of [
    ['CPF', '', /11 números/], ['CPF', '123.456', /11 números/], ['CPF', '123.456.789-00', /não é válido/], ['CPF', '000.000.000-00', /não é válido/],
    ['Proposta', '', /número da proposta/], ['Proposta', '12345678', /não parece/], ['Proposta', '10101 a', /não parece/],
    ['Nome', 'ab', /3 letras/], ['Nome', '...', /3 letras/], ['Nome', 'Cliente 1', /sem números/]
  ]) { const r = termo(tipo, valor); assert.equal(r.termo, '', tipo + ' ' + valor); assert.match(r.erro, erro); }
});

test('telefone da conversa não é aceito nem quando passa na conta do CPF', () => {
  const r = termo('CPF', '123.456.789-09', ['(12) 345678909']);
  assert.equal(r.termo, ''); assert.match(r.erro, /telefone da conversa/);
  assert.equal(termo('CPF', '12345678909', ['5512345678909']).termo, '');
});

test('os avisos da consulta viram as situações da especificação', () => {
  // textos de erMesa()
  assert.equal(rnDadosErro('abra o ER (Paymobi) uma vez neste navegador para o painel saber o endereço'), 'nunca');
  assert.equal(rnDadosErro('sessão do ER expirada: entre no ER neste navegador'), 'sessao');
  assert.equal(rnDadosErro('a conta EXEMPLO, que está logada no ER deste navegador, não é aprovadora da Mesa de Crédito: ...'), 'acesso');
  assert.equal(rnDadosErro('resposta do ER sem a lista de propostas (HTTP 200)'), 'formato');
  assert.equal(rnDadosErro('o ER não respondeu (HTTP -1)'), 'resposta');
  assert.equal(rnDadosErro('outro texto'), 'resposta');
});

const linha = (proposta, situacao, data, nome = 'Cliente Exemplo') => ({ proposta, situacao, data, nome, filial: 'Loja' });
test('ordem, destaque e repetidas', () => {
  const linhas = [linha('1', '10 - Efetivada', '10/08/2026 09:00'), linha('2', '30 - Não Efetivada', '01/12/2026 09:00'), linha('3', '10 - Efetivada', '10/08/2026 15:00'), linha('4', '10 - Efetivada', '20/11/2025 10:00'), linha('1', '10 - Efetivada', '10/08/2026 09:00')];
  const r = rnDadosPropostas(linhas, 'CPF', 'x');
  assert.deepEqual(r.itens.map(i => i.proposta), ['2', '3', '1', '4']);
  assert.equal(r.sugerida, '3');   // "Não Efetivada" não conta
  assert.deepEqual([r.itens[0].situacao, r.itens[0].data], ['Não Efetivada', '01/12/2026']);
  assert.equal(rnDadosPropostas(linhas, 'Nome', 'x').sugerida, '');
  assert.equal(rnDadosPropostas([linha('1', 'Cancelada', '')], 'CPF', 'x').sugerida, '');
  assert.deepEqual(rnDadosPropostas(linhas, 'Proposta', '3').itens.map(i => i.proposta), ['3']);
  assert.deepEqual(rnDadosPropostas(linhas, 'Proposta', '9').itens, []);
});
