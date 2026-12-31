// Relatórios e coleta: a fila no painel do ER e a leitura da página do MobFacil. Só dados fictícios. Rodar com: node --test
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { abrirNavegador, navegador, CPF } from './pagina-simulada.mjs';

const MOTOR = 'https://enviamotor.mobfacil.com.br/x', SITE = 'https://paymobi.com.br/x';
const credito = { qtd: '1', val: '100,00', score: '600', consultas: '2', reprov: '' };

describe('Relatórios e coleta', { skip: !navegador && 'sem Chrome nem Edge neste computador', concurrency: 5 }, () => {
  let nav;
  before(async () => { nav = await abrirNavegador(); });
  after(() => nav && nav.fechar());

  /* ---- painel do ER ---- */
  // linhas: propostas na tabela da Mesa [proposta, situação, analista]; motor: o que o iframe do MobFacil gravaria
  const com = ({ linhas = [], dados = {}, rotas = {}, motor = credito }, fazer) => async () => {
    const p = await nav.pagina({ er: true, dados: { modo: 'coleta', auditoriaCompleta: false, copiarAoConcluir: false, ...dados }, cenario: { rotas: {
      MesaAnaliseMobFacil: x => '<iframe src="https://motor.invalid/' + x.lngProposta + '"></iframe>', DetalhePropostaAnalise: () => '<div>sem itens</div>', ...rotas }, motor } });
    try {
      await p.na(l => {
        document.body.insertAdjacentHTML('beforeend', '<input type="hidden" id="txtCaminhoSistema" value="/ErCardWeb/"><table id="tabMesaCreditoLista"><thead><tr><th>Proposta</th><th>Situação</th><th>Data/Hora</th><th>Cliente</th><th>Analista</th><th>Pto Atendimento</th></tr></thead><tbody></tbody></table>');
        window.mesa = x => { document.querySelector('#tabMesaCreditoLista tbody').innerHTML = x.map(([n, sit, ana = 'MASTER']) => `<tr><td onclick="objMesaCredito.DetalheProposta('${n}')">${n}</td><td>${sit}</td><td>10/12/2026 10:30</td><td>CLIENTE ${n}</td><td>${ana}</td><td>EMPRESA - LOJA A</td></tr>`).join(''); };
        mesa(l); teste.perguntas = []; teste.aceita = true; window.confirm = m => { teste.perguntas.push(m); return teste.aceita; };
        window.q = s => document.querySelector('#mf-p ' + s); window.aviso = () => q('#mf-msg').textContent;
        window.lista = v => { q('#mf-lista').value = v; q('#mf-lista').dispatchEvent(new Event('input')); };
        window.relatorio = v => { q('#mf-modo').value = v; q('#mf-modo').dispatchEvent(new Event('change')); };
        window.copiado = b => { teste.copiados.length = 0; q(b).click(); return teste.copiados[0]; };
        teste.avisos = []; new MutationObserver(() => teste.avisos.push(aviso())).observe(q('#mf-msg'), { childList: true });
        teste.abertos = [];
        const gravar = (id, d) => { const t = GM_getValue('dados', {}); t[id] = { ...t[id], ...d }; GM_setValue('dados', t); }; window.gravar = gravar;
        // no lugar da página do MobFacil: grava o resultado, como o iframe faria
        new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(f => {
          const id = f.tagName === 'IFRAME' && (f.src.match(/motor\.invalid\/(\d+)/) || [])[1]; if (!id) return;
          teste.abertos.push(id); const mt = teste.cenario.motor;
          setTimeout(() => { if (typeof mt === 'function') return mt(id, gravar); gravar(id, mt); GM_setValue('fim', id); }, 60);
        }))).observe(document.body, { childList: true });
      }, linhas);
      await fazer(p); assert.deepEqual(await p.na(() => teste.erros), []);
    } finally { await p.fechar(); }
  };
  const fim = p => p.ate(() => /^(Fila concluída|Pausado)/.test(aviso()));
  const iniciar = async (p, l) => { await p.na(x => { if (x) lista(x); q('#mf-ini').click(); }, l); await p.dormir(80); };

  test('68: "Copiar c/ proposta" avisa que Nome, CPF e IMEI vão vazios', com({ dados: { fila: ['1'], feitas: ['1'], dados: { 1: credito } } }, async p => {
    assert.match(await p.na(() => { q('#mf-cid').click(); return aviso(); }), /colunas B, C e D \(Nome, CPF e IMEI\) vão vazias e apagam/);
  }));

  test('69: outra aba coletando: Copiar, Resetar, Ler da tela e trocar de relatório não mexem na coleta', com({ linhas: [['9', 'EFETIVADA']], dados: { rodando: true, batida: Date.now() + 36e5, fila: ['1', '2'], feitas: ['1'], dados: { 1: credito }, modo: 'coleta' } }, async p => {
    const r = await p.na(async () => {
      lista('7\n8'); q('#mf-cop').click(); const a = aviso(); await q('#mf-tela').onclick(); const b = aviso(); await q('#mf-res').onclick(); const c = aviso(); relatorio('rendas');
      return [a, b, c, aviso(), teste.dados.fila, teste.dados.feitas, teste.dados.modo, Object.keys(teste.dados.dados), q('#mf-modo').value];
    });
    assert.match(r[0], /Cópia PARCIAL da coleta que está rodando em outra aba \(1 de 2/); assert.match(r[1], /coleta rodando em outra aba/); assert.match(r[2], /coleta rodando em outra aba/);
    assert.match(r[3], /pause ou espere terminar para trocar de relatório/); assert.deepEqual(r.slice(4), [['1', '2'], ['1'], 'coleta', ['1'], 'coleta']);
  }));

  test('70: proposta repetida na lista colada: coletada uma vez, copiada nas duas linhas', com({ linhas: [['1', 'EFETIVADA'], ['2', 'EFETIVADA']], dados: { copiarAoConcluir: true }, motor: (id, gravar) => { gravar(id, { qtd: id, val: '0', score: '600', consultas: '0' }); GM_setValue('fim', id); } }, async p => {
    await iniciar(p, '1\n2\n1'); await fim(p);
    const coluna = "split('\\n').map(l => l.split('\\t')[0])";   // a cópia automática do fim e a do botão
    assert.deepEqual(await p.rodar(`[teste.abertos, teste.copiados[0].${coluna}, copiado('#mf-cop').${coluna}, teste.dados.feitas]`), [['1', '2'], ['1', '2', '1'], ['1', '2', '1'], ['1', '2']]);
  }));

  test('71 e 72: lista colada durante a coleta mantém a linha da cancelada; o relatório não troca no meio', com({ linhas: [['1', 'EFETIVADA'], ['2', 'CANCELADA'], ['3', 'EFETIVADA']], motor: (id, gravar) => setTimeout(() => { gravar(id, { qtd: id, val: '0', score: '600', consultas: '0' }); GM_setValue('fim', id); }, 500) }, async p => {
    await p.na(() => q('#mf-tela').onclick()); await iniciar(p); await p.ate(() => /^Rodando: /.test(q('#mf-st').textContent));
    assert.equal(await p.na(() => { lista('1\n2\n3'); return q('#mf-modo').disabled; }), true);
    await fim(p); await iniciar(p); await fim(p);
    assert.deepEqual(await p.na(() => [teste.dados.fila, copiado('#mf-cop').split('\n').map(l => l.split('\t')[0])]), [['1', '2', '3'], ['1', '', '3']]);
  }));

  test('72 e 94: fila pausada: Continuar só no mesmo relatório, e Iniciar pergunta antes de apagar', com({ linhas: [['1', 'EFETIVADA'], ['2', 'EFETIVADA']], dados: { fila: ['1', '2'], feitas: ['1'], dados: { 1: credito }, modoFila: 'coleta' } }, async p => {
    const r = await p.na(async () => { relatorio('rendas'); await q('#mf-cont').onclick(); const a = aviso(); relatorio('coleta'); teste.aceita = false; await q('#mf-ini').onclick(); return [a, teste.perguntas[0], aviso(), teste.dados.feitas, Object.keys(teste.dados.dados)]; });
    assert.match(r[0], /iniciada no relatório Auditoria/); assert.match(r[1], /pausada em 1 de 2/); assert.match(r[2], /Coleta mantida/); assert.deepEqual(r.slice(3), [['1'], ['1']]);
  }));

  const pagina = (sit, extra = '') => `<dl><dt>Digitador</dt><dd>000 VENDEDOR A - LOJA</dd></dl><dl><dt>Situação</dt><dd>${sit}</dd></dl><dl><dt>Valor da Compra</dt><dd>R$ 1864,00</dd></dl><dl><dt>IMEI</dt><dd>000000000000001</dd></dl>${extra}`;
  test('73 e 100: lista colada: a situação que mudou sai a da página da proposta, com aviso; valor sem ponto é lido inteiro', com({
    dados: { modo: 'valortransacao', meta: { 1: { id: '1', sit: '05 - PENDENTE', dh: '01/12/2026 09:00', cli: 'CLIENTE 1', ana: 'MASTER', loja: 'EMPRESA - LOJA A', dts: '01/12/2026' } } },
    rotas: { DetalheProposta: () => ({ texto: '<div></div>' }), MesaAnaliseProposta: () => '<dl><dt>Digitador</dt><dd>000 VENDEDOR A - LOJA</dd></dl><dl><dt>Situação</dt><dd>07 - REPR AUT</dd></dl><dl><dt>Valor da Compra</dt><dd>R$ 1864,00</dd></dl>' } }, async p => {
    await iniciar(p, '1'); await fim(p); assert.match(await p.na(() => teste.avisos[0]), /Fora da tabela da tela agora: 1\./);
    const r = await p.na(() => [aviso(), copiado('#mf-dlin').split('\t'), copiado('#mf-dval')]);
    assert.match(r[0], /Mudaram de situação desde a última leitura da Mesa: 1 \(agora: REPR AUT\)/);
    assert.deepEqual([r[1][2], r[1][5], r[1][7], r[1][10]], ['07 - REPR AUT', 'N/A', 'N/A', 'N/A']); assert.match(r[2], /1\.864,00/);
  }));

  test('74 e 98: Reprovadas espera valor e quantidade; sem eles, avisa; não coletada fica em branco', com({ linhas: [['1', 'REPROVADA'], ['2', 'REPROVADA'], ['3', 'REPROVADA']], dados: { modo: 'reprovadas' }, motor: (id, gravar) => {
    gravar(id, { reprov: '(P1) Reprovar: cliente abaixo do ponto de corte (score=351)', score: '351' });
    setTimeout(() => { if (id === '1') gravar(id, { qtd: '3', val: '500,00' }); GM_setValue('fim', id); }, 500);
  } }, async p => {
    await iniciar(p, '1\n2'); await fim(p);
    const r = await p.na(() => { const a = aviso(), html = copiado('#mf-cop'); GM_setValue('fila', ['1', '2', '3']); q('#mf-lista').value = '1\n2\n3'; return [a, html, copiado('#mf-cop').split('<tr>').pop()]; });
    assert.match(r[0], /Sem o valor ou a quantidade de restrições[^\n]*: 2(\n|$)/); assert.match(r[1], /Restrições: R\$500,00/); assert.match(r[1], /Quantidade: 3/); assert.doesNotMatch(r[2], /N\/A/);
  }));

  test('78: página da proposta falhou: a proposta não fica pronta, e o Continuar lê de novo sem repetir o crédito', com({ linhas: [['1', 'EFETIVADA']], dados: { auditoriaCompleta: true, lerAbaCliente: false }, motor: { ...credito, cpf: CPF.a.replace(/\D/g, '') },
    rotas: { DetalheProposta: () => (window.caiu = !window.voltou) ? { status: 500, texto: 'erro' } : '<dl><dt>Digitador</dt><dd>000 VENDEDOR A - LOJA</dd></dl><dl><dt>Valor da Compra</dt><dd>R$ 900,00</dd></dl><dl><dt>IMEI</dt><dd>000000000000001</dd></dl>', MesaAnaliseProposta: () => ({ status: 500, texto: 'erro' }) } }, async p => {
    await iniciar(p, '1'); await fim(p); assert.match(await p.na(() => aviso()), /Falhas[^\n]*1 \(página da proposta não carregou\)/); assert.deepEqual(await p.na(() => teste.dados.feitas), []);
    await p.na(() => { window.voltou = true; q('#mf-msg').textContent = ''; q('#mf-cont').click(); }); await fim(p);
    const r = await p.na(() => [teste.dados.feitas, teste.abertos.length, copiado('#mf-cfull').split('\t')]); assert.deepEqual([r[0], r[1], r[2][3], r[2][11], r[2][14]], [['1'], 1, '000000000000001', 'R$ 900,00', 'VENDEDOR A']);
  }));

  test('79, 112 e 113: sem digitador: vendedor N/A, nunca o campo seguinte, e não fica "falta"', com({ linhas: [['1', 'EFETIVADA']], dados: { auditoriaCompleta: true, lerAbaCliente: false }, motor: { ...credito, cpf: CPF.a.replace(/\D/g, '') },
    rotas: { DetalheProposta: () => '<div><dl><dt>Digitador</dt><dd> </dd></dl><dl><dt>Analista</dt><dd>ANALISTA B</dd></dl><dl><dt>Valor da Compra</dt><dd>R$ 900,00</dd></dl><dl><dt>IMEI</dt><dd>000000000000001</dd></dl></div>', MesaAnaliseProposta: () => '<div></div>' } }, async p => {
    await iniciar(p, '1'); await fim(p);
    const r = await p.na(() => { const v = copiado('#mf-cfull').split('\t')[14], a = aviso(); q('#mf-fal').click(); return [v, a, aviso()]; });
    assert.equal(r[0], 'N/A'); assert.match(r[1], /não informar \(ex\.: entrada, IMEI\) sai N\/A/); assert.equal(r[2], 'Tudo completo!');
  }));

  test('98: reprovada antes do MobFacil e a aba Cliente não respondeu: o CPF falta, não vira N/A', com({ linhas: [['1', 'REPROVADA']], dados: { auditoriaCompleta: true, lerAbaCliente: false },
    rotas: { DetalhePropostaAnalise: () => '<a class="item-analise-menu-option"><div class="menu-option--body"><span>IDADE</span><span>REPROVADO</span></div></a><div><p>x</p><p>IDADE INDEFINIDA</p></div>', MesaAnaliseCliente: () => ({ status: 500, texto: '' }),
      DetalheProposta: () => '<dl><dt>Digitador</dt><dd>000 VENDEDOR A - LOJA</dd></dl><dl><dt>Valor da Compra</dt><dd>R$ 900,00</dd></dl><dl><dt>IMEI</dt><dd>000000000000001</dd></dl>', MesaAnaliseProposta: () => '<div></div>' } }, async p => {
    await iniciar(p, '1'); await fim(p); assert.match(await p.na(() => aviso()), /Falhas[^\n]*1 \(CPF não lido/); assert.equal(await p.na(() => copiado('#mf-cfull').split('\t')[2]), '');
  }));

  test('97: "Mais cópias" some no Diário e em Rendas, onde não tem o que mostrar', com({}, async p => {
    assert.deepEqual(await p.na(() => ['coleta', 'valortransacao', 'rendas', 'reprovadas'].map(m => { relatorio(m); return [...document.querySelectorAll('#mf-p button')].find(b => /Mais cópias/.test(b.textContent)).style.display; })), ['', 'none', 'none', '']);
  }));

  /* ---- página do MobFacil ---- */
  const motor = async (dados, antes, fazer) => {
    const p = await nav.pagina({ endereco: MOTOR, dados: { rodando: true, atualId: '123', auditoriaCompleta: true, ...dados }, antes });
    try { await fazer(p); assert.deepEqual(await p.na(() => teste.erros), []); } finally { await p.fechar(); }
  };
  // árvore como a do MobFacil: [profundidade, texto, fechado]. memoria = os nós que a página guarda na memória (React)
  const montar = () => {
    window.name = 'mfColeta123';
    window.arvore = ns => ns.map(([d, t, f]) => `<div class="ant-tree-treenode">${'<i class="ant-tree-indent-unit"></i>'.repeat(d)}<span class="ant-tree-switcher ant-tree-switcher_${f ? 'close' : 'open'}"></span><span class="ant-tree-title">${t}</span></div>`).join('');
    window.tela = (cartao, ns) => { document.body.innerHTML = `<div class="ant-card-body"><p>ID da proposta: 123 </p><p>Fluxo processado: P1 </p><p>${cartao}</p><p> Exibir</p></div><div class="ant-tree">${arvore(ns)}</div>`; };
    window.memoria = ns => { const raiz = [], pilha = []; ns.forEach(([d, title]) => { const n = { title, children: [] }; (d ? pilha[d - 1].children : raiz).push(n); pilha[d] = n; }); document.querySelector('.ant-tree').__reactFiber$x = { memoizedProps: { treeData: raiz } }; };
    window.lido = () => (teste.dados.dados || {})[123] || {};
    window.CREDITO = [[0, 'Exibir fluxos'], [1, 'Fluxos P1'], [2, '10/12/2026 às 10:00:00'], [3, 'Cpf: 00000000000'], [3, 'RegrasDeNegocios'], [4, 'calculaRisco'], [5, 'QuantidadeRestritivos: 3'], [5, 'ValorRestritivos: 500.5'], [4, 'classificacaoRiscoDeCredito'], [5, 'valorScore: 351']];
  };

  test('74 e 99: Reprovadas espera a mensagem e os dados de crédito que chegam depois do cartão', () => motor({ modo: 'reprovadas' }, montar, async p => {
    await p.na(() => { tela('', CREDITO.slice(0, 3)); setTimeout(() => { tela('(P1) Reprovar: cliente abaixo do ponto de corte (score=351)', CREDITO.slice(0, 3)); }, 700); setTimeout(() => memoria(CREDITO), 1500); });
    await p.ate(() => teste.dados.fim === '123'); assert.deepEqual(await p.na(() => { const { qtd, val, score, reprov } = lido(); return [qtd, val, score, /ponto de corte/.test(reprov)]; }), ['3', '500,5', '351', true]);
  }));

  test('75: reprovação por faixa não some quando vem junto com outra', () => motor({ modo: 'reprovadas' }, montar, async p => {
    await p.na(() => { tela('(P1) Reprovar: renda inferior a mínima permitida (1621 reais) (atual=R$1300) (P1) Reprovar: faixa E acima do limite permitido (Restritivo=R$0, Qtde=0, Passagens=0) (atual: R$1360, 1, 0) (P1) Derivar mesa: outro', CREDITO); memoria(CREDITO); });
    await p.ate(() => lido().reprov); assert.equal(await p.na(() => lido().reprov), '(P1) Reprovar: renda inferior a mínima permitida (1621 reais) (atual=R$1300) ¦ (P1) Reprovar: faixa E acima do limite permitido (Restritivo=R$0, Qtde=0, Passagens=0) (atual: R$1360, 1, 0)');
  }));

  // o nó das consultas não abre: só vale 0 se a memória da página confirma que não há nada dentro
  for (const [nome, confirma, valor] of [['sem confirmação, o dado fica faltando', false, null], ['confirmado pela página, vale 0', true, '0']]) test('76: consultas que não abrem: ' + nome, () => motor({ modo: 'coleta' }, montar, async p => {
    await p.na(ok => {
      const ns = [...CREDITO, [3, 'Biros'], [4, 'SPCBrasil'], [5, 'result'], [6, 'return_object'], [7, 'resultado'], [8, 'consultaRealizada', true]];
      tela('ok', ns); if (ok) memoria(ns);
    }, confirma);
    await p.ate(() => /caminho consultas: vazio|^fim/.test((((teste.dados.debug || {})[123] || {}).historico || []).map(x => x.etapa).join(' ') + (teste.dados.fim ? 'fim' : '')) || (teste.dados.fim === '123'));
    assert.equal(await p.na(() => lido().consultas ?? null), valor);
  }));

  test('77: MobFacil lento é lido depois de 40 s; se não abrir em 60 s, a fila é avisada', async () => {
    const adianta = s => { const d = Date.now.bind(Date); Date.now = () => d() + s * 1000; };
    await motor({ modo: 'reprovadas' }, montar, async p => { await p.na(adianta, 40); await p.dormir(500); await p.na(() => { tela('(P1) Reprovar: idade (atual=17)', CREDITO); memoria(CREDITO); }); await p.ate(() => lido().reprov); });
    await motor({ modo: 'reprovadas' }, montar, async p => { await p.na(adianta, 61); await p.ate(() => teste.dados.fim === '123'); });
    await motor({ modo: 'reprovadas' }, () => { window.name = ''; }, async p => { await p.na(adianta, 61); await p.dormir(600); assert.notEqual(await p.na(() => teste.dados.fim), '123'); });   // MobFacil aberto por alguém: não é a coleta
  });

  test('80: site da Paymobi escondido (temporizador da página lento) continua respondendo', async () => {
    const p = await nav.pagina({ endereco: SITE, antes: () => { const si = window.setInterval; window.setInterval = (f, ms) => si(f, Math.max(ms, 60000)); document.addEventListener('mfBpConsulta', e => { teste.consulta = JSON.parse(e.detail); }); } });
    try { await p.na(() => { teste.dados.bpPedido = { id: 'p1', ts: Date.now(), cpfs: ['00000000000'] }; }); await p.ate(() => teste.consulta && teste.consulta.id === 'p1'); assert.ok(await p.na(() => Date.now() - teste.dados.bpVivo < 12000)); } finally { await p.fechar(); }
  });
});
