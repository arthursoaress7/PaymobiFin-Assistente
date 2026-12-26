// Formatação e validação de CPF, usadas pela análise do RD e pelo painel Parcela Já. Rodar com: node --test
// Só CPFs de exemplo, sem dados de clientes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { funcoesDoScript } from './apoio.mjs';

const { fmtCpf, cpfValido } = funcoesDoScript('fmtCpf', 'cpfValido');

test('CPF válido, com e sem pontuação', () => {
  for (const c of ['123.456.789-09', '12345678909', '123 456 789 09', ' 123.456.789-09 ', '111.444.777-35']) assert.equal(cpfValido(c), true, c);
});

test('dígito verificador 0 quando o resto da conta é 10', () => {
  assert.equal(cpfValido('000.000.006-04'), true);
});

test('dígito verificador errado: no primeiro, no segundo e nos dois', () => {
  for (const c of ['123.456.789-17', '123.456.789-00', '123.456.789-10']) assert.equal(cpfValido(c), false, c);
});

test('números todos iguais não são CPF', () => {
  for (let n = 0; n <= 9; n++) assert.equal(cpfValido(String(n).repeat(11)), false, String(n));
});

test('números a mais, a menos, vazio e nulo', () => {
  for (const c of ['1234567890', '123456789091', '', 'abc', null, undefined]) assert.equal(cpfValido(c), false, String(c));
});

test('celular de 11 dígitos não passa por CPF', () => {
  for (const t of ['11987654321', '(11) 90000-0000', '(11) 90000-0001']) assert.equal(cpfValido(t), false, t);
});

test('formata só com 11 números; o resto fica em branco', () => {
  assert.equal(fmtCpf('12345678909'), '123.456.789-09');
  assert.equal(fmtCpf('123.456.789-09'), '123.456.789-09');
  assert.equal(fmtCpf('00000000604'), '000.000.006-04');
  for (const c of ['1234567890', '123456789091', '', null, undefined]) assert.equal(fmtCpf(c), '', String(c));
});
