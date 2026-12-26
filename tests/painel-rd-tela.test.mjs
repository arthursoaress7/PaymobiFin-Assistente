// Contas da moldura do painel no RD: posição, tamanho e valores salvos. Rodar com: node --test
// Lê as funções puras do script, entre os marcadores rn:puro.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const script = fs.readFileSync(new URL('../paymobifin-assistente.user.js', import.meta.url), 'utf8');
const puro = script.match(/\/\* rn:puro:inicio[\s\S]*?\/\* rn:puro:fim \*\//)[0];
const R = new Function(puro + '\nreturn { rnTelaPosSalva, rnTelaTamSalvo, rnTelaCaber, rnTelaPuxar };')();

const janela = { w: 1366, h: 768 };
const caixa = { left: 500, top: 100, right: 860, bottom: 400, width: 360, height: 300 };
const padrao = { w: null, h: null };

test('posição salva: válida é mantida, inválida vira padrão', () => {
  assert.deepEqual(R.rnTelaPosSalva({ x: 10, y: 20 }), { x: 10, y: 20 });
  for (const p of [null, undefined, 'x', {}, { x: 10 }, { x: NaN, y: 1 }, { x: '10', y: 20 }]) assert.equal(R.rnTelaPosSalva(p), null);
});

test('tamanho salvo: respeita os limites e aceita só uma medida', () => {
  assert.deepEqual(R.rnTelaTamSalvo({ w: 420, h: null }), { w: 420, h: null });
  assert.deepEqual(R.rnTelaTamSalvo({ w: 9999, h: 10 }), { w: 720, h: 240 });
  assert.deepEqual(R.rnTelaTamSalvo({ w: 10, h: 500 }), { w: 300, h: 500 });
  for (const t of [null, undefined, 'x', {}, { w: '420', h: NaN }]) assert.deepEqual(R.rnTelaTamSalvo(t), padrao);
});

test('o painel nunca sai da janela', () => {
  assert.deepEqual(R.rnTelaCaber({ x: 5000, y: 5000 }, caixa, janela), { x: 1366 - 360 - 8, y: 768 - 300 - 8 });
  assert.deepEqual(R.rnTelaCaber({ x: -50, y: -50 }, caixa, janela), { x: 8, y: 8 });
  assert.deepEqual(R.rnTelaCaber({ x: 200, y: 90 }, caixa, janela), { x: 200, y: 90 });
  assert.deepEqual(R.rnTelaCaber({ x: 200, y: 90 }, caixa, { w: 320, h: 200 }), { x: 8, y: 8 }); // não cabe: o topo fica visível
});

test('puxar a direita ou a base não move o painel', () => {
  assert.deepEqual(R.rnTelaPuxar('d', caixa, 960, 0, padrao, janela), { tam: { w: 460, h: null }, pos: { x: 500, y: 100 } });
  assert.deepEqual(R.rnTelaPuxar('b', caixa, 0, 550, padrao, janela), { tam: { w: null, h: 450 }, pos: { x: 500, y: 100 } });
  assert.deepEqual(R.rnTelaPuxar('db', caixa, 960, 550, padrao, janela).tam, { w: 460, h: 450 });
});

test('puxar a esquerda mantém a borda direita parada, inclusive nos limites', () => {
  for (const x of [400, 850, -500]) {
    const r = R.rnTelaPuxar('e', caixa, x, 0, padrao, janela);
    assert.equal(r.pos.x + r.tam.w, caixa.right);
    assert.ok(r.tam.w >= 300 && r.tam.w <= 720 && r.pos.x >= 8);
  }
});

test('limites: 300 a 720 de largura, 240 de altura e borda da janela', () => {
  assert.equal(R.rnTelaPuxar('d', caixa, 510, 0, padrao, janela).tam.w, 300);
  assert.equal(R.rnTelaPuxar('d', caixa, 9999, 0, padrao, janela).tam.w, 720);
  assert.equal(R.rnTelaPuxar('d', { ...caixa, left: 900, right: 1260 }, 9999, 0, padrao, janela).tam.w, 1366 - 8 - 900);
  assert.equal(R.rnTelaPuxar('b', caixa, 0, 110, padrao, janela).tam.h, 240);
  assert.equal(R.rnTelaPuxar('b', caixa, 0, 9999, padrao, janela).tam.h, 768 - 8 - 100);
});
