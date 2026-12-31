// Atendimento: ficha, textos, parcelas e mensagens. Só dados fictícios. Rodar com: node --test
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { abrirNavegador, navegador, CPF } from './pagina-simulada.mjs';

const A = { nome: 'Cliente Exemplo A', proposta: '10101', cpf: CPF.a, imei: '000000000000001', filial: 'Loja A', vendedor: 'VENDEDOR A', dataProposta: '10/08/2026', valorParcela: 'R$ 100,00', parcelaAtual: '4', vencParcelaAtual: '10/12/2026', parcelasAtraso: '1', diasAtraso: '9', vencMaisAntigo: '10/12/2026', periodoVenc: '10/09/2026 a 10/08/2027' };
const B = { nome: 'Cliente Exemplo B', proposta: '20202', cpf: CPF.b, valorParcela: 'R$ 250,00' };   // sem IMEI, loja, atraso: o que falta não pode vir do A
const parcelas = [3, 4, 5].map(num => ({ num, venc: '2026-' + (num + 8) + '-10', valor: 10000, saldo: num === 3 ? 0 : 10000, dias: 0, situacao: num === 3 ? 'Liquidada' : 'Aberta' }));

describe('Atendimento', { skip: !navegador && 'sem Chrome nem Edge neste computador', concurrency: 4 }, () => {
  let nav;
  before(async () => { nav = await abrirNavegador(); });
  after(() => nav && nav.fechar());

  // aceita: a resposta das perguntas (confirm); as perguntas ficam em teste.perguntas
  async function com(fazer, { tela = 'negociacao', aceita = true } = {}) {
    const p = await nav.pagina({ er: true });
    try {
      await p.na((t, ok) => {
        teste.perguntas = []; teste.aceita = ok; window.confirm = m => { teste.perguntas.push(m); return teste.aceita; };
        window.q = s => document.querySelector('#mf-p ' + s);
        window.campo = (c, v) => { const e = [...document.querySelectorAll('#mf-p [data-campo="' + c + '"]')].find(x => x.closest('#mf-at-form, #mf-at-desbloqueio, #mf-at-baixa, #mf-at-mensagens').style.display !== 'none'); if (v !== undefined) { e.value = v; e.dispatchEvent(new Event('input')); e.dispatchEvent(new Event('change')); } return e ? e.value : null; };
        window.opcao = (s, v) => { q(s).value = v; q(s).dispatchEvent(new Event('change')); };
        window.tela = x => q('.mf-at-seg button[data-at="' + x + '"]').click();
        window.aplica = (campos, botao, ps) => { sessionStorage.setItem('mfBuscaCliente', JSON.stringify({ cliente: { campos, origem: {}, avisos: [], parcelas: ps } })); q(botao || '#mf-at-aplicar').click(); };
        window.aviso = () => q('#mf-msg') ? q('#mf-msg').textContent : document.querySelector('#mf-msg').textContent;
        tela(t);
      }, tela, aceita);
      await fazer(p);
      assert.deepEqual(await p.na(() => teste.erros), []);
    } finally { await p.fechar(); }
  }

  // ---- telas de desbloqueio e baixa ----
  test('"Novo desbloqueio" limpa só a tela dele quando há acordo em andamento; sem acordo, limpa a ficha', () => com(async p => {
    const r = await p.na(a => {
      aplica(a); campo('contato', '11900000001'); campo('valor_entrada', '77,00'); tela('desbloqueios'); aplica(a, '#mf-at-desb-aplicar'); q('#mf-at-desb-novo').click(); const m = aviso(); tela('negociacao');
      return [m, campo('proposta'), campo('contato'), campo('valor_entrada')];
    }, A);
    assert.match(r[0], /Campos desta tela limpos\. Os dados de Cliente Exemplo A ficaram/); assert.deepEqual(r.slice(1), ['10101', '11900000001', '77,00']);
  }));

  test('105: "3 a 5" nas parcelas negociadas sai como frase certa', () => com(async p => {
    const r = await p.na(() => {
      opcao('#mf-at-modalidade', 'folego'); Object.entries({ nome: 'Cliente Exemplo A', proposta: '10101', data_pagamento: '2026-12-10', data_restante: '2026-12-20', valor_total_juros: '300,00', valor_pago_parcial: '100,00' }).forEach(([k, v]) => campo(k, v));
      return ['3 a 5', '4', '4 e 5'].map(t => { campo('parcela_negociada', t); q('#mf-at-confirmacao').click(); const tr = q('#mf-at-msg-extra [data-campo="tratamento"], #mf-at-msg-extra select'); if (tr) { tr.value = tr.options[1].value; ['input', 'change'].forEach(e => tr.dispatchEvent(new Event(e, { bubbles: true }))); q('#mf-at-confirmacao').click(); } return (q('#mf-at-msg-texto').value.match(/acordo referente (.*?) do seu contrato/) || [, aviso()])[1]; });
    });
    assert.deepEqual(r, ['às 3ª a 5ª parcelas', 'à 4ª parcela', 'às 4ª e 5ª parcelas']);
  }));

  // ---- a ficha é de um cliente só ----
  for (const [tela, botao] of [['negociacao', '#mf-at-aplicar'], ['mensagens', '#mf-ng-aplicar'], ['desbloqueios', '#mf-at-desb-aplicar'], ['baixa', '#mf-at-baixa-aplicar']])
    test('aplicar outro cliente em "' + tela + '": não sobra nada do anterior', () => com(async p => {
      await p.na((a, bt, t) => { tela('negociacao'); aplica(a); campo('contato', '11900000001'); campo('valor_entrada', '77,00'); campo('observacoes', 'só do A'); q('#mf-ng-frases').click(); tela(t); }, A, botao, tela);
      await p.na((b, bt) => aplica(b, bt), B, botao);
      const r = await p.na(() => { tela('negociacao'); return { p: teste.perguntas, proposta: campo('proposta'), imei: campo('imei'), filial: campo('filial'), contato: campo('contato'), dias: campo('dias_atraso'), entrada: campo('valor_entrada'), obs: campo('observacoes'), pedido: q('#mf-ng-f-pedido').value }; });
      assert.match(r.p.at(-1), /A ficha está com Cliente Exemplo A \(proposta 10101\)[\s\S]*Cliente Exemplo B \(proposta 20202\)[\s\S]*será apagado/);
      assert.deepEqual([r.proposta, r.imei, r.filial, r.contato, r.dias, r.obs, r.pedido], ['20202', '', '', '', '', '', '']);
      assert.notEqual(r.entrada, '77,00');
    }, { tela }));

  test('aplicar outro cliente e responder não: a ficha fica como estava', () => com(async p => {
    const r = await p.na((a, b) => { aplica(a); campo('contato', '11900000001'); teste.aceita = false; aplica(b); return [campo('proposta'), campo('nome'), campo('contato'), aviso()]; }, A, B);
    assert.deepEqual(r.slice(0, 3), ['10101', 'Cliente Exemplo A', '11900000001']); assert.match(r[3], /Nada mudou/);
  }));

  test('aplicar o mesmo cliente de novo: guarda o que foi digitado à mão', () => com(async p => {
    const r = await p.na(a => { aplica(a); campo('contato', '11900000001'); campo('observacoes', 'digitado'); aplica(a); return [campo('contato'), campo('observacoes'), teste.perguntas]; }, A);
    assert.deepEqual(r, ['11900000001', 'digitado', []]);
  }));

  test('"Usar em: Atendimento" com a Baixa manual aberta: a lista de parcelas é a do cliente novo', () => com(async p => {
    const r = await p.na((a, b, ps) => { aplica(a, '#mf-at-baixa-aplicar', ps); const antes = campo('baixa_parcela'); aplica(b, '#mf-bs-usar-neg', []); const e = q('#mf-at-baixa-campos [data-campo="baixa_parcela"]'); return [antes, e.tagName, e.value, campo('baixa_vencimento'), campo('proposta')]; }, A, B, parcelas);
    assert.deepEqual(r, ['4', 'INPUT', '', '', '20202']);
  }, { tela: 'baixa' }));

  test('a busca preenche sozinha a ficha vazia, mesmo já com a data de hoje no contato', () => com(async p => {
    const r = await p.na(() => { const antes = campo('data_contato'); q('#mf-at-novo').click(); return [antes, teste.perguntas]; });
    assert.match(r[0], /^\d{4}-\d\d-\d\d$/); assert.deepEqual(r[1], []);   // só a data de hoje não é ficha com dados
  }));

  // ---- planilha ----
  test('"Trazer do acordo" usa o que o sistema liberou, não o que o cliente pediu', () => com(async p => {
    const r = await p.na(() => { campo('quantidade_parcelas', '10'); campo('data_entrada', '2026-12-01'); campo('aceita_quantidade_parcelas', '8'); campo('aceita_data_entrada', '2026-12-15'); q('#mf-at-sugerir').click(); return [campo('qtd_parcelas_neg'), campo('data_1pag')]; });
    assert.deepEqual(r, ['8', '2026-12-15']);
  }));

  const acordo = () => { campo('nome', 'Cliente Exemplo A'); campo('proposta', '10101'); campo('quantidade_parcelas', '10'); campo('valor_parcela_acordo', '100,00'); campo('abrangencia_tipo', 'apartir'); campo('parcela_inicial', '4'); };
  const coluna = async (p, i) => (await p.na(() => teste.copiados.at(-1))).split('\t')[i];

  test('copiar a linha gera o que falta: o "Acordo Realizado" automático não deixa o "Pedido" em branco', () => com(async p => {
    await p.na(acordo); await p.ate(() => q('#mf-ng-f-acordo').value); await p.na(() => q('#mf-at-copiar').click());
    assert.equal(await coluna(p, 15), 'A partir da 4°'); assert.match(await coluna(p, 16), /10 parcelas/); assert.match(await coluna(p, 17), /Prosseguimos/); assert.deepEqual(await p.na(() => teste.perguntas), []);
  }));
  test('copiar sem o que falta: diz quais colunas vão em branco e respeita o não', () => com(async p => {
    const r = await p.na(() => { campo('nome', 'Cliente Exemplo A'); campo('proposta', '10101'); q('#mf-ng-f-acordo').value = 'escrito à mão'; q('#mf-at-copiar').click(); return [teste.perguntas.at(-1), teste.copiados.length]; });
    assert.match(r[0], /em branco para a planilha: Pedido do cliente/); assert.equal(r[1], 0);
  }, { aceita: false }));
  test('mudar o acordo atualiza os textos gerados, e só eles', () => com(async p => {
    await p.na(acordo); await p.na(() => { q('#mf-ng-frases').click(); campo('quantidade_parcelas', '12'); campo('parcela_inicial', '5'); });
    await p.ate(() => /12 parcelas/.test(q('#mf-ng-f-pedido').value)); assert.equal(await p.na(() => q('#mf-ng-f-parcela').value), 'A partir da 5°');
    await p.na(() => { q('#mf-ng-f-pedido').value = 'escrito à mão'; campo('aceita_quantidade_parcelas', '9'); }); await p.ate(() => /9 parcelas/.test(q('#mf-ng-f-acordo').value));
    assert.equal(await p.na(() => q('#mf-ng-f-pedido').value), 'escrito à mão');
  }));

  // ---- parcelas da Renegociação ----
  const montar = () => { campo('nome', 'Cliente Exemplo A'); campo('proposta', '10101'); campo('responsavel', 'Equipe'); campo('quantidade_parcelas', '3'); campo('valor_parcela_acordo', '100,00'); campo('data_reneg', '2026-12-01'); q('#mf-at-plano-gerar').click(); };
  test('acordo mudou depois de montar as parcelas: avisa e não copia as antigas', () => com(async p => {
    await p.na(montar); assert.equal(await p.na(() => q('#mf-at-plano .mf-at-plano-velho')), null);
    await p.na(() => campo('valor_parcela_acordo', '150,00')); await p.ate(() => q('#mf-at-plano .mf-at-plano-velho'));
    const r = await p.na(() => { teste.aceita = false; q('#mf-at-copiar').click(); const n = teste.copiados.length; teste.aceita = true; q('#mf-at-copiar').click(); const m = teste.copiados.length; q('#mf-at-copiar').click(); return [n, m, teste.copiados.at(-1)]; });
    assert.deepEqual(r.slice(0, 2), [0, 0]); assert.match(r[2], /R\$ 150,00/); assert.doesNotMatch(r[2], /R\$ 100,00/);
  }, { tela: 'renegociacao' }));
  test('voltar o acordo ao valor montado: o aviso some', () => com(async p => {
    await p.na(montar); await p.na(() => campo('valor_parcela_acordo', '150,00')); await p.ate(() => q('#mf-at-plano .mf-at-plano-velho'));
    await p.na(() => campo('valor_parcela_acordo', '100,00')); await p.ate(() => !q('#mf-at-plano .mf-at-plano-velho'));
  }, { tela: 'renegociacao' }));

  // ---- Fôlego: pago maior que o total ----
  const folego = () => { opcao('#mf-at-modalidade', 'folego'); campo('nome', 'Cliente Exemplo A'); campo('proposta', '10101'); campo('parcela_negociada', '3'); campo('data_pagamento', '2026-12-10'); campo('data_restante', '2026-12-20'); campo('valor_total_juros', '300,00'); campo('valor_pago_parcial', '100,00'); };
  test('pago maior que o total: apaga o restante antigo e nenhuma mensagem sai', () => com(async p => {
    const r = await p.na(f => { (0, eval)('(' + f + ')')(); const antes = campo('valor_restante'); campo('valor_pago_parcial', '400,00'); const depois = campo('valor_restante'); q('#mf-at-confirmacao').click(); return [antes, depois, q('#mf-at-msg-texto').value, aviso()]; }, String(folego));
    assert.deepEqual(r.slice(0, 3), ['200,00', '', '']); assert.match(r[3], /é maior que o total/);
  }));
  test('o erro de uma modalidade não trava a outra', () => com(async p => {
    const r = await p.na((f, g) => { (0, eval)('(' + f + ')')(); campo('valor_pago_parcial', '400,00'); opcao('#mf-at-modalidade', 'entrada'); (0, eval)('(' + g + ')')(); q('#mf-ng-frases').click(); return [aviso(), q('#mf-ng-f-pedido').value]; }, String(folego), String(acordo));
    assert.doesNotMatch(r[0], /maior que/); assert.match(r[1], /10 parcelas/);
  }));

  // ---- mensagens ----
  test('data que faltava derrubava a linha da entrada sem avisar: agora diz o que preencher', () => com(async p => {
    const r = await p.na(f => { (0, eval)('(' + f + ')')(); campo('valor_entrada', '200,00'); q('#mf-at-confirmacao').click(); const um = [q('#mf-at-msg-texto').value, aviso()]; campo('data_entrada', '2026-12-10'); q('#mf-at-confirmacao').click(); return [...um, q('#mf-at-msg-texto').value]; }, String(acordo));
    assert.equal(r[0], ''); assert.match(r[1], /Data da entrada/); assert.match(r[2], /Entrada: R\$ 200,00, em 10\/12\/2026/);
  }));

  test('antecipação: uma parcela diz que é só uma; várias falam em quitação do contrato; Sr. ou Sra. pelo Tratamento', () => com(async p => {
    const r = await p.na(a => {
      aplica(a); tela('mensagens'); opcao('#mf-ng-modelo', 'antecipacao');
      const gera = () => { q('#mf-ng-gerar').click(); return q('#mf-ng-texto').value; }, chave = () => q('#mf-ng-campos [data-campo="antecipa_varias"]');
      campo('nome', a.nome); campo('data_pagamento', '2026-12-10'); campo('valor_na_data_pagamento', '90,00'); campo('vencimento_original', '2027-01-08');
      const l = []; campo('parcela_antecipada', '3'); l.push(gera());
      campo('parcela_antecipada', '3 a 12'); opcao('#mf-ng-campos [data-campo="tratamento"]', 'Senhora'); l.push(gera());
      campo('parcela_antecipada', '3'); chave().checked = true; chave().dispatchEvent(new Event('change')); l.push(gera());
      return l;
    }, A);
    assert.match(r[0], /^Sr\. Cliente Exemplo A, segue/); assert.match(r[0], /\nParcela antecipada: 3°\n/); assert.match(r[0], /para a antecipação de apenas uma parcela, o pagamento será via PIX/); assert.doesNotMatch(r[0], /contrato|\{\{/);
    assert.match(r[1], /^Sra\. Cliente Exemplo A, segue/); assert.match(r[1], /\nParcelas antecipadas: 3° a 12°\n/); assert.match(r[1], /para a quitação antecipada do contrato, o pagamento/); assert.match(r[2], /quitação antecipada do contrato/);
  }));

  // ---- outra aba ----
  test('trocar a modalidade em outra aba não muda o acordo aberto aqui', () => com(async p => {
    const r = await p.na(f => { (0, eval)('(' + f + ')')(); teste.dados.negModalidade = 'folego'; teste.dados.negModeloAtual = 'antecipacao'; q('#mf-ng-frases').click(); return [q('#mf-ng-f-pedido').value, q('#mf-at-modalidade').value]; }, String(acordo));
    assert.match(r[0], /10 parcelas/); assert.equal(r[1], 'entrada');
  }));

  // ---- histórico ----
  test('abrir um registro do histórico limpa a mensagem e a calculadora do cliente anterior', () => com(async p => {
    await p.na(acordo); await p.ate(() => q('#mf-ng-f-acordo').value);
    const r = await p.na((a, b) => {
      q('#mf-at-registrar').click(); q('#mf-at-novo').click(); aplica(b); q('#mf-at-deb-valor').value = '250,00'; q('#mf-at-msg-texto').value = 'mensagem do B'; q('#mf-at-msg-caixa').style.display = '';
      const acha = () => [...document.querySelectorAll('#mf-hs-lista button')].find(x => /Atendimento/.test(x.textContent));
      for (let i = 0; i < 2 && !acha(); i++) q('#mf-hs-lista .mf-hs-item').click();   // abre o registro
      const bt = acha(); if (!bt) return 'sem botão: ' + q('#mf-hs-lista').innerText; bt.click();
      return [campo('proposta'), q('#mf-at-msg-texto').value, q('#mf-at-msg-caixa').style.display, q('#mf-at-deb-valor').value];
    }, A, B);
    assert.deepEqual(r, ['10101', '', 'none', '']);
  }));
});
