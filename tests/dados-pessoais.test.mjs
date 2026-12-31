// Dados pessoais: o que não pode sair no Diagnóstico, no console, para o Gemini nem na tela de login. Só dados fictícios. Rodar com: node --test
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { funcoesDoScript } from './apoio.mjs';
import { abrirNavegador, navegador, CPF } from './pagina-simulada.mjs';

const { rnIa: I } = funcoesDoScript('rnIa');

test('a máscara cobre os formatos que passavam', () => {
  const limpar = I.esconder({ nomes: ['Marco Exemplo'], cpf: CPF.a, proposta: '4321' });
  for (const fone of ['00.90000.0001', '00-90000-0001', '(00) 9 0000-0001', '00  90000  0001', '90000-0001', '00.9.0000.0001', '11.9.1234.5678', '11.9.2012.5678']) assert.equal(limpar('liga ' + fone + ' hoje'), 'liga [TELEFONE] hoje', fone);
  assert.equal(limpar('111,444,777,35'), '[CPF]'); assert.equal(limpar(CPF.a.replace(/[.-]/g, ',')), '[CPF DO CLIENTE]');
  assert.equal(limpar('nasci em 05/03/88 e ela em 1-2-09'), 'nasci em [DATA] e ela em [DATA]');
  assert.equal(limpar('proposta 4321, pago R$ 4321 ou 4321 reais ou 4.321,00'), 'proposta [PROPOSTA DO CLIENTE], pago R$ 4321 ou 4321 reais ou 4.321,00');
  assert.equal(limpar('aqui é o Marco, o Marco Exemplo'), 'aqui é o [CLIENTE], o [CLIENTE]');
});
test('valores, parcelas e datas do acordo continuam no texto', () => {
  const limpar = I.esconder({ nomes: ['Marco Exemplo'], cpf: CPF.a, proposta: '2026' });
  for (const t of ['pago 200 em 28-12-2026', 'vence 05/01/27 e 05.02.27', '12 parcelas de R$ 1.234,56', 'dia 10 de marco pago', 'só em marco de 2027', 'até março', '150, 200, 300 e 40 reais', 'em 2026 eu pago']) assert.equal(limpar(t), t, t);
});

describe('na página', { skip: !navegador && 'sem Chrome nem Edge neste computador', concurrency: 4 }, () => {
  let nav;
  before(async () => { nav = await abrirNavegador(); });
  after(() => nav && nav.fechar());
  const pessoa = { cpf: CPF.a, nome: 'CLIENTE EXEMPLO A', rendaInf: '1518', rendaBiro: '2000', reprov: '', qtd: 2 };

  test('Diagnóstico: só as propostas da fila, e nada de CPF, nome, renda ou e-mail', async () => {
    const debug = { versao: 'x', dadosAteAgora: pessoa, linhas: [] };
    const p = await nav.pagina({ er: true, dados: { fila: ['10101'], dados: { 10101: pessoa, 99999: { ...pessoa, cpf: CPF.b } }, debug: { 10101: debug, 'sem-id': debug }, extra: { 10101: { email: 'a@exemplo.invalid', cpfCliente: CPF.a } } } });
    try {
      const t = await p.na(() => { document.querySelector('#mf-dbg').click(); return teste.copiados.at(-1); }), d = JSON.parse(t);
      for (const x of [CPF.a, CPF.b, CPF.a.replace(/\D/g, ''), 'EXEMPLO', '1518', 'exemplo.invalid', '99999']) assert.equal(t.includes(x), false, x);
      assert.deepEqual(d.dados, { 10101: { cpf: 'tem', nome: 'tem', rendaInf: 'tem', rendaBiro: 'tem', reprov: 'vazio', qtd: 'tem' } }); assert.equal(d.debug['10101'].dadosAteAgora.cpf, 'tem');
    } finally { await p.fechar(); }
  });

  const login = '<form id="frmLogin"><input id="txtUsuario"><input id="txtSenha" type="password"><button type="button" onclick="objLogin.Login()">Entrar</button></form>';
  const troca = { contas: [{ usuario: 'CONTAEXEMPLO', apelido: 'Teste' }], trocaConta: { usuario: 'CONTAEXEMPLO', quando: Date.now(), etapa: 'login' } };
  // a tela já precisa estar montada quando o script começa
  const script = fs.readFileSync(new URL('../paymobifin-assistente.user.js', import.meta.url), 'utf8');
  const comTela = (html, dados) => nav.pagina({ er: true, dados, script: 'document.body.insertAdjacentHTML("afterbegin", ' + JSON.stringify(html) + ');\n' + script });
  for (const [caso, html, digita] of [['na tela de login do ER', login, true], ['em outra tela que pede senha', '<form id="outro"><input type="text"><input type="password" id="x"><button>ok</button></form>', false]])
    test('senha salva ' + caso + ': ' + (digita ? 'digita' : 'não digita'), async () => {
      const p = await comTela(html, { ...troca, senhasContas: { contaexemplo: 'inventada' } });
      try { await p.dormir(500); assert.equal(await p.na(() => document.querySelector('input[type=password]:not(#mf-p input)').value), digita ? 'inventada' : ''); } finally { await p.fechar(); }
    });

  test('equipe: na tela de login não conecta; depois do login, sim', async () => {
    const p = await nav.pagina({ er: true, dados: { equipeAtiva: true, equipeNome: 'Pessoa Um', equipeSecret: 's'.repeat(20), equipeChave: 'c'.repeat(40) } });
    try {
      await p.dormir(900); assert.equal(await p.na(() => teste.dados.equipeLider), undefined);
      await p.na(() => { const d = document.createElement('div'); d.id = 'divNomeCliente'; d.innerHTML = '<a><i class="fa-user"></i>FUNCIONARIO</a>'; document.body.appendChild(d); });
      await p.ate(() => teste.dados.equipeLider);
    } finally { await p.fechar(); }
  });

  test('nome que começa com = não vira fórmula na planilha', async () => {
    const p = await nav.pagina({ er: true });
    try {
      const r = await p.na(() => {
        document.querySelector('#mf-p .mf-at-seg button[data-at="desbloqueios"]').click();
        const c = (k, v) => { const e = document.querySelector('#mf-at-desb-campos [data-campo="' + k + '"]'); e.value = v; e.dispatchEvent(new Event('input')); };
        c('nome', '=SOMA(1;1)'); c('proposta', '10101'); c('obs_desbloqueio', '+ ligou'); document.querySelector('#mf-at-desb-copiar').click(); return teste.copiados.at(-1).split('\t');
      });
      assert.equal(r[0], '10101'); assert.equal(r[1], ' =SOMA(1;1)'); assert.equal(r.at(-1), ' + ligou');
    } finally { await p.fechar(); }
  });
});
