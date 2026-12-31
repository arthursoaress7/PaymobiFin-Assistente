// Busca do topo, CAC, PEFIN, troca de conta, datas da Mesa e CCB pelo nome: cliente e contrato certos. Só dados fictícios. Rodar com: node --test
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { funcoesDoScript } from './apoio.mjs';
import { abrirNavegador, navegador, cliente, contrato, br, CPF } from './pagina-simulada.mjs';

const codigo = fs.readFileSync(new URL('../paymobifin-assistente.user.js', import.meta.url), 'utf8');
const F = funcoesDoScript('cacContratoDaProposta', 'cacAtraso');

test('contrato da proposta: número, data mais próxima, empate, nenhum e sem data', () => {
  const l = (...x) => x.map(([data, atraso, proposta = '']) => ({ data, atraso, proposta })), ref = { proposta: '10101', data: '10/08/2026 10:30' };
  const acha = (lista, r = ref) => { const { i, motivo } = F.cacContratoDaProposta(lista, r, 10); return [i, motivo]; };
  assert.deepEqual(acha(l(['10/01/2025', 300], ['12/08/2026', 5])), [1, '']);              // o da proposta, não o mais atrasado
  assert.deepEqual(acha(l(['12/08/2026', 5], ['10/08/2026', 0])), [1, '']);                // o de data mais próxima
  assert.deepEqual(acha(l(['10/08/2026', 5], ['11/08/2026', 90, '10101'])), [1, '']);      // o CAC informou o número
  assert.deepEqual(acha(l(['10/08/2026', 5], ['10/08/2026', 90])), [1, 'empate']);
  assert.deepEqual(acha(l(['10/01/2025', 5], ['21/08/2026', 90])), [1, 'data']);
  assert.deepEqual(acha(l(['', 5])), [0, 'semData']);
  assert.deepEqual(acha(l(['10/01/2025', 5], ['10/01/2026', 90]), null), [1, '']);         // sem proposta para comparar: o mais atrasado
  assert.deepEqual(acha([]), [-1, '']);
});
test('atraso do contrato: parcela paga com atraso não conta', () => {
  assert.equal(F.cacAtraso([{ saldo: 0, dias: 200 }, { saldo: 100, dias: 10 }, { saldo: null, dias: 90, situacao: 'Liquidada' }]), 10);
  assert.equal(F.cacAtraso([{ saldo: 0, dias: 200 }]), 0); assert.equal(F.cacAtraso(null), 0);
});

describe('na página do ER', { skip: !navegador && 'sem Chrome nem Edge neste computador', concurrency: 4 }, () => {
  let nav;
  before(async () => { nav = await abrirNavegador(); });
  after(() => nav && nav.fechar());

  const TOPO = '<div id="divNomeCliente"><p>CONTA</p><a><i class="fa fa-user"></i> MESA1</a></div><a id="sair" onclick="void 0">Sair</a>';
  const DUAS_CONTAS = { contas: [{ usuario: 'MESA1', apelido: '' }, { usuario: 'MASTER1', apelido: '' }], cacContaMaster: 'MASTER1' };
  async function com({ clientes = [cliente('10101')], rotas = {}, dados = {}, topo = '', aceita = true, erros = 0 }, fazer) {
    const p = await nav.pagina({ er: true, clientes, dados, cenario: { rotas }, script: `document.body.insertAdjacentHTML('afterbegin', ${JSON.stringify(topo)});\nwindow.perguntas = []; window.confirm = t => { perguntas.push(t); return ${aceita}; }; window.saiu = 0; document.addEventListener('click', e => { if (e.target.id === 'sair') window.saiu++; });\n` + codigo });
    try { await fazer(p); assert.equal((await p.na(() => teste.erros)).length, erros, JSON.stringify(await p.na(() => teste.erros))); } finally { await p.fechar(); }
  }
  const buscar = (p, t) => p.na(x => { document.querySelector('#mf-bs-termo').value = x; document.querySelector('#mf-bs-buscar').click(); }, t);
  const msg = (p, t) => p.ate(x => document.querySelector('#mf-msg').textContent.includes(x), t);
  const pronto = (p, nome = 'Cliente Exemplo A') => p.ate(n => { const s = JSON.parse(sessionStorage.getItem('mfBuscaCliente') || 'null'); return s && !s.etapa && s.cliente && s.cliente.parcelas && s.cliente.campos.nome === n; }, nome);
  const texto = (p, s) => p.na(x => document.querySelector(x).innerText, s);
  const conta = (...contratos) => [{ conta: '9001', contratos }];
  const campo = (p, k) => p.na(x => (JSON.parse(sessionStorage.getItem('mfBuscaCliente')) || { cliente: { campos: {} } }).cliente.campos[x], k);

  test('8: dois contratos no CPF: usa o da proposta, não o mais atrasado, e avisa do outro', () =>
    com({ clientes: [cliente('10101', { contas: conta(contrato('70002', { data: '05/01/2025', valor: 99900, mesesAtras: 9 }), contrato('70001', { data: '11/08/2026', valor: 10000, pagas: 3 })) })] }, async p => {
      await buscar(p, CPF.a); await pronto(p); await msg(p, 'outro contrato em atraso: 70002');
      assert.equal(await campo(p, 'valorParcela'), 'R$ 100,00');
      assert.match(await texto(p, '#mf-bs-res'), /outro contrato em atraso: 70002/);
    }));

  test('8: contrato de outra data: avisa, não preenche a ficha sozinho e pergunta antes de usar', () =>
    com({ aceita: false, clientes: [cliente('10101', { contas: conta(contrato('70009', { data: '05/01/2025' })) })] }, async p => {
      await buscar(p, CPF.a); await pronto(p); await msg(p, 'podem não ser o mesmo negócio');
      assert.match(await texto(p, '#mf-bs-res'), /O contrato 70009 é de 05\/01\/2025 e a proposta 10101 é de 10\/08\/2026/);
      assert.equal(await p.na(() => perguntas.length), 0);
      await p.na(() => document.querySelector('#mf-bs-usar-neg').click());
      assert.match(await p.na(() => perguntas[0]), /Usar estes dados mesmo assim/);
      assert.equal(await p.na(() => (document.querySelector('#mf-at-cliente [data-campo=nome], [data-campo=nome]') || {}).value || ''), '');
    }));

  const IGUAIS = [cliente('10101', { nome: 'PESSOA IGUAL' }), cliente('20202', { nome: 'PESSOA IGUAL', cpf: CPF.b, data: '01/09/2026', contas: [{ conta: '9002', contratos: [contrato('70002')] }] }), cliente('10102', { nome: 'PESSOA IGUAL' })];
  test('9: PEFIN pelo nome com duas pessoas iguais: pergunta pelo CPF e não junta', () => com({ clientes: IGUAIS }, async p => {
    await p.na(() => { document.querySelector('#mf-pf-termo').value = 'pessoa igual'; document.querySelector('#mf-pf-add').click(); });
    await p.ate(() => document.querySelectorAll('#mf-pf-escolha button').length === 2);
    assert.match(await texto(p, '#mf-pf-st'), /pessoas diferentes com o mesmo nome/);
    const botoes = await p.na(() => [...document.querySelectorAll('#mf-pf-escolha button')].map(b => b.textContent));
    assert.ok(botoes.some(b => b.includes(CPF.a) && b.includes('2 proposta')) && botoes.some(b => b.includes(CPF.b) && b.includes('1 proposta')), botoes.join('|'));
    await p.na(cpf => [...document.querySelectorAll('#mf-pf-escolha button')].find(b => b.textContent.includes(cpf)).click(), CPF.b);
    await p.ate(cpf => document.querySelector('#mf-pf-lista').textContent.includes(cpf), CPF.b);
    assert.match(await p.na(() => document.querySelector('#mf-pf-lista').textContent), /Proposta 20202/);
  }));

  test('63 e 64: PEFIN avisa o contrato que o ER não respondeu e não conta parcela paga como atraso', () => {
    const pago = contrato('70002', { pagas: 12, mesesAtras: 13 }); pago.parcelas.forEach(q => { q.dias = 400; });
    return com({ clientes: [cliente('10101', { contas: conta(contrato('70001', { pagas: 3 }), pago, contrato('70003')) })], rotas: { DetalheCompra: q => (q.strAutorizacao === '70003' ? { status: 500 } : null) } }, async p => {
      await p.na(cpf => { document.querySelector('#mf-pf-termo').value = cpf; document.querySelector('#mf-pf-add').click(); }, CPF.a);
      await p.ate(() => document.querySelector('#mf-pf-lista').textContent.includes('contrato CAC'));
      const t = await p.na(() => document.querySelector('#mf-pf-lista').textContent);
      assert.match(t, /contrato CAC 70001/); assert.match(t, /o ER não respondeu: contrato 70003\. Pode haver dívida mais antiga/);
    });
  });

  test('63: na busca, o contrato que não respondeu aparece no aviso', () =>
    com({ clientes: [cliente('10101', { contas: conta(contrato('70001'), contrato('70003')) })], rotas: { DetalheCompra: q => (q.strAutorizacao === '70003' ? { status: 500 } : null) } }, async p => {
      await buscar(p, CPF.a); await msg(p, 'O ER não respondeu ao(s) contrato(s) 70003');
    }));

  test('59: outra aba com coleta ou CCB: não troca de conta', () =>
    com({ topo: TOPO, dados: { ...DUAS_CONTAS, abasOcupadas: { outra: { roda: ['um download de CCBs'], perde: [], ts: Date.now() }, fechada: { roda: ['uma coleta de relatório'], perde: [], ts: 1 } } } }, async p => {
      await p.na(() => { document.querySelector('#mf-conta-sel').value = 'MASTER1'; document.querySelector('#mf-conta-trocar').click(); });
      await msg(p, 'outra aba do ER está com um download de CCBs.');
      assert.deepEqual(await p.na(() => ['trocaConta' in teste.dados, saiu]), [false, 0]);
    }));

  test('59: com a lista PEFIN aberta, a troca pergunta mesmo com a confirmação desligada', () =>
    com({ topo: TOPO, aceita: false, dados: { ...DUAS_CONTAS, trocaSemConfirmacao: true } }, async p => {
      await p.na(cpf => { document.querySelector('#mf-pf-termo').value = cpf; document.querySelector('#mf-pf-add').click(); }, CPF.a);
      await p.ate(() => document.querySelector('#mf-pf-lista').textContent.includes('contrato CAC'));
      await p.ate(() => Object.values(teste.dados.abasOcupadas || {}).some(x => x.perde.length));
      assert.equal(JSON.stringify(await p.na(() => teste.dados.abasOcupadas)).includes('Exemplo'), false);   // só o nome do trabalho, nada do cliente
      await p.na(() => { document.querySelector('#mf-conta-sel').value = 'MASTER1'; document.querySelector('#mf-conta-trocar').click(); });
      assert.match(await p.na(() => perguntas[0]), /Vai se perder:\n- a lista PEFIN \(1 cliente\(s\)\), nesta aba/); assert.equal(await p.na(() => saiu), 0);
    }));

  test('60: a troca terminou em outra conta: a busca não fica presa', () =>
    com({ topo: TOPO, dados: { ...DUAS_CONTAS, trocaConta: { usuario: 'MASTER1', quando: Date.now(), etapa: 'login' } } }, async p => {
      assert.equal(await p.na(() => teste.dados.trocaConta.etapa), 'conferir');
      await buscar(p, CPF.a); await pronto(p);
    }));

  test('61: buscar outro cliente enquanto o primeiro carrega: fica o segundo', () => {
    const b = cliente('20202', { nome: 'Cliente Exemplo B', cpf: CPF.b, contas: [{ conta: '9002', contratos: [contrato('70002', { valor: 20000 })] }] });
    return com({ clientes: [cliente('10101'), b], rotas: { CentralPesquisaCliente: q => (q.strCliente === '12345678909' ? { ...{ texto: teste.er('CentralPesquisaCliente', q) }, atraso: 700 } : null) } }, async p => {
      await buscar(p, CPF.a); await p.ate(() => teste.pedidos.some(x => x.rota === 'CentralPesquisaCliente'));
      await buscar(p, CPF.b); await pronto(p, 'Cliente Exemplo B');
      assert.deepEqual([await campo(p, 'proposta'), await campo(p, 'valorParcela')], ['20202', 'R$ 200,00']);
      await p.dormir(900); assert.equal(await campo(p, 'proposta'), '20202');
      assert.equal((await p.na(() => teste.pedidos.filter(x => x.rota === 'BuscaCartao').length)), 1);   // o primeiro não chegou a abrir protocolo
    });
  });

  test('62: CAC que falhou não vira "não trouxe dados", e a Mesa com erro não vira "não encontrado"', async () => {
    await com({ rotas: { CentralPesquisaCliente: { status: 500 } } }, async p => { await buscar(p, CPF.a); await msg(p, 'sem os dados de cobrança. Não consegui consultar o CAC (o ER respondeu com erro 500)'); });
    await com({ topo: '<div id="divPrincipal"><div id="divMesaCredito">Não foi localizada nenhuma proposta</div></div>', rotas: { MesaCreditoLista: { status: 500 }, FilaPropostasLista: '<div>Não foi localizada nenhuma proposta</div>' } }, async p => {
      await p.na(() => { document.querySelector('#mf-bs-cac').checked = false; });
      await buscar(p, CPF.a); await msg(p, 'Isso não quer dizer que o cliente não existe');
      await buscar(p, '10101'); await msg(p, 'Não consegui procurar "10101"');
    });
  });

  test('62: a busca não usa a situação filtrada na tela', () =>
    com({ topo: '<select id="txtSituacao"><option value="99">Canceladas</option></select>' }, async p => {
      await buscar(p, CPF.a); await pronto(p);
      assert.equal(await p.na(() => JSON.parse(teste.pedidos.find(x => x.rota === 'MesaCreditoLista').p.strDados).strSituacao), '00');
    }));

  test('62: mais de um cadastro no CAC: espera a escolha, sem dizer que não achou', () =>
    com({ clientes: [cliente('10101', { contas: [{ conta: '9001', contratos: [contrato('70001')] }, { conta: '9002', contratos: [contrato('70002', { valor: 20000 })] }] })] }, async p => {
      await buscar(p, CPF.a); await msg(p, 'O CAC achou mais de um cadastro'); await p.dormir(3500);
      assert.match(await texto(p, '#mf-bs-st'), /Escolha o cadastro/);
      await p.na(() => document.querySelectorAll('#mf-cac-escolha button')[1].click()); await pronto(p); assert.equal(await campo(p, 'valorParcela'), 'R$ 200,00');
    }));

  test('65: internet caiu durante o CAC: avisa e não sai da conta', () =>
    com({ topo: TOPO, dados: DUAS_CONTAS, rotas: { CentralPesquisaCliente: () => { throw new Error('sem rede'); } } }, async p => {
      await p.na(cpf => { document.querySelector('#mf-cac-termo').value = cpf; document.querySelector('#mf-cac-buscar').click(); }, CPF.a);
      await msg(p, 'Não consegui consultar o CAC (erro de rede)'); assert.deepEqual(await p.na(() => [saiu, 'trocaConta' in teste.dados]), [0, false]);
    }));
  test('65: sem direito de pesquisar por nome continua indo para a master', () =>
    com({ topo: TOPO, dados: DUAS_CONTAS, rotas: { CentralPesquisaCliente: '<div>Usuário sem direito de pesquisa por nome de cliente</div>' } }, async p => {
      await p.na(() => { document.querySelector('#mf-cac-termo').value = 'exemplo'; document.querySelector('#mf-cac-buscar').click(); });
      await p.ate(() => saiu === 1); assert.equal(await p.na(() => teste.dados.trocaConta.usuario), 'MASTER1');
    }));

  // Mesa falsa: o menu abre com as datas de anteontem até hoje; filtrar mostra só o que é do período
  const MESA = `window.MostraConsulta = () => { document.body.insertAdjacentHTML('afterbegin', '<div id="divMesaCredito"><input id="txtDataInicial" value="${br(new Date(Date.now() - 2 * 864e5))}"><input id="txtDataFinal" value="${br(new Date())}"><div id="l"></div></div>'); desenha(); };
    window.filtrou = 0; window.desenha = () => { const ids = document.querySelector('#txtDataInicial').value === '${br(new Date())}' ? ['30001'] : ['30001', '29999']; document.querySelector('#l').innerHTML = '<table id="tabMesaCreditoLista"><thead><tr><th>Proposta</th><th>Situação</th></tr></thead><tbody>' + ids.map(x => '<tr><td onclick="objMesaCredito.DetalheProposta(' + x + ')">' + x + '</td><td>10 - Efetivada</td></tr>').join('') + '</tbody></table>'; };
    window.objMesaCredito = { MesaCredito() { window.filtrou++; desenha(); } };`;
  test('66: "Ler da tela" com a Mesa fechada: abre, põe a data de hoje e só então lê', () =>
    com({ topo: `<a href="." onclick="MostraConsulta('MesaCredito')">Mesa</a>` }, async p => {
      await p.rodar(MESA + '0'); await p.na(() => { document.querySelector('#mf-modo').value = 'coleta'; document.querySelector('#mf-tela').click(); });
      await p.ate(() => document.querySelector('#mf-lista').value.trim()); assert.deepEqual(await p.na(() => [document.querySelector('#mf-lista').value, filtrou]), ['30001', 1]);
      await p.dormir(1600); assert.equal(await p.na(() => filtrou), 1);   // uma vez só
    }));
  test('66: com as datas do dia desligadas, a leitura avisa o período da Mesa', () =>
    com({ topo: `<a href="." onclick="MostraConsulta('MesaCredito')">Mesa</a>`, dados: { mesaHoje: false } }, async p => {
      await p.rodar(MESA + '0'); await p.na(() => { document.querySelector('#mf-modo').value = 'coleta'; document.querySelector('#mf-tela').click(); });
      await msg(p, 'ATENÇÃO: a Mesa está filtrada de ');
    }));

  const fila = linhas => '<table id="tabPropostasLista"><thead><tr><th></th><th>Proposta</th><th>Sit</th><th>Cliente</th><th></th><th></th><th></th><th></th><th>CPF</th><th>Assinatura</th></tr></thead><tbody>'
    + linhas.map(([n, sit, cpf]) => `<tr><td onclick="objFilaPropostas.MostraDetalheProposta('${n}','C')"></td><td>${n}</td><td>${sit}</td><td>PESSOA IGUAL</td><td></td><td></td><td></td><td></td><td>${cpf}</td><td>Assinado digitalmente</td></tr>`).join('') + '</tbody></table>';
  const baixar = async (p, item) => {
    await p.na(x => {
      window.abertas = []; const ouve = []; window.jQuery = () => ({ on: (_, h) => ouve.push(h), off() {}, modal() {} });
      window.objFilaPropostas = { FilaPropostas() {}, DetalheProposta() {}, MostraDetalheProposta(id) { abertas.push(id); setTimeout(() => ouve.forEach(h => h({}, { status: 500 }, { url: '/FilaPropostas/DetalhePropostaCadastro' }))); } };
      document.body.insertAdjacentHTML('beforeend', '<input id="txtPropostasPesquisa">');
      document.querySelector('#mf-ccb-lista').value = x; document.querySelector('#mf-ccb-baixar').click();
    }, item);
    await msg(p, 'Não baixadas:'); return p.na(() => [abertas, document.querySelector('#mf-msg').textContent]);
  };
  test('67: CCB pelo nome: a cancelada do mesmo cliente não impede a certa', () =>
    com({ rotas: { FilaPropostasLista: fila([['111', '50 - CANCELADA', CPF.a], ['222', '10 - EFETIVADA', CPF.a]]) } }, async p => assert.deepEqual((await baixar(p, 'Pessoa Igual'))[0], ['222'])));
  test('67: CCB pelo nome com duas pessoas iguais: não abre nenhuma e pede o número', () =>
    com({ topo: `<div style="display:none">${fila([['222', '10 - EFETIVADA', CPF.a]])}</div>`, rotas: { FilaPropostasLista: fila([['222', '10 - EFETIVADA', CPF.a], ['333', '10 - EM ANALISE', CPF.b]]) } }, async p => {
      const [abertas, t] = await baixar(p, 'Pessoa Igual'); assert.deepEqual(abertas, []); assert.match(t, /2 pessoas com este nome/);
    }));
});
