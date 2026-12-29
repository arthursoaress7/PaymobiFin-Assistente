// Planilha de encerramento do RD (A–N): a hora em que o cliente chamou (coluna M) e a ordem das colunas. Rodar com: node --test
// Só dados fictícios.
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { funcoesDoScript } from './apoio.mjs';
import { abrirNavegador, navegador, conversa, cliente } from './pagina-simulada.mjs';

const { momentoDe, contatoDe, horaDe, ultimaDoCliente } = funcoesDoScript('momentoDe', 'contatoDe', 'horaDe', 'ultimaDoCliente');
const c = meta => ({ quem: 'Cliente', texto: 'x', meta }), a = meta => ({ quem: 'Atendente', texto: 'x', meta: 'Atendente - ' + meta }), s = meta => ({ quem: 'Sistema', texto: 'x', meta });
const hora = (...msgs) => horaDe(contatoDe(msgs, 24));

describe('hora em que o cliente chamou', () => {
  test('lê a data e a hora como o RD escreve, com ou sem o nome de quem atende', () => {
    for (const m of ['7 novembro, 2026 10:33', 'Atendente - 7 novembro, 2026 10:33', '7 Novembro 2026 10:33 ']) assert.deepEqual(momentoDe(m), new Date(2026, 10, 7, 10, 33), m);
    assert.deepEqual(momentoDe('1 março, 2026 06:05'), new Date(2026, 2, 1, 6, 5));
    for (const m of ['', null, undefined, '10:33', '7 novembro, 2026', '7 brumário, 2026 10:33']) assert.equal(momentoDe(m), null, String(m));
  });
  test('é a primeira mensagem do cliente, não a última nem a do atendente', () =>
    assert.equal(hora(a('7 dezembro, 2026 08:00'), c('7 dezembro, 2026 09:05'), a('7 dezembro, 2026 09:20'), c('7 dezembro, 2026 14:40')), '09:05'));
  test('contato antigo na mesma conversa não conta: vale o que veio depois da pausa de 24 h', () =>
    assert.equal(hora(c('9 outubro, 2026 16:41'), a('9 outubro, 2026 17:00'), c('7 dezembro, 2026 11:23'), c('7 dezembro, 2026 11:30')), '11:23'));
  test('conversa que vira o dia sem pausa de 24 h é um contato só', () =>
    assert.equal(hora(c('7 dezembro, 2026 18:10'), a('8 dezembro, 2026 09:00'), c('8 dezembro, 2026 20:15')), '18:10'));
  test('a pausa conta a partir de 24 h exatas', () => {
    assert.equal(hora(c('7 dezembro, 2026 10:00'), c('8 dezembro, 2026 10:00')), '10:00');
    assert.equal(hora(c('7 dezembro, 2026 10:01'), c('8 dezembro, 2026 10:00')), '10:01');
    assert.equal(hora(c('7 dezembro, 2026 09:59'), c('8 dezembro, 2026 10:00')), '10:00');
  });
  test('mensagem da equipe dias depois não muda a hora', () =>
    assert.equal(hora(c('7 dezembro, 2026 11:23'), a('7 dezembro, 2026 11:40'), a('19 dezembro, 2026 06:25')), '11:23'));
  test('aviso do RD não emenda dois contatos', () =>
    assert.equal(hora(c('7 dezembro, 2026 08:00'), s('8 dezembro, 2026 07:00'), c('9 dezembro, 2026 06:30')), '06:30'));
  test('sem mensagem do cliente, ou sem data: vazio, que vira N/A na planilha', () => {
    assert.equal(hora(a('7 dezembro, 2026 11:40')), ''); assert.equal(hora(c('')), ''); assert.equal(hora(), '');
  });
  test('última mensagem do cliente: a da equipe não conta; sem nenhuma, 0', () => {
    assert.equal(ultimaDoCliente([c('7 dezembro, 2026 11:23'), a('9 dezembro, 2026 08:00')]), +new Date(2026, 11, 7, 11, 23));
    assert.equal(ultimaDoCliente([a('9 dezembro, 2026 08:00')]), 0);
  });
});

describe('planilha de encerramento, em página simulada', { skip: !navegador && 'sem Chrome nem Edge neste computador' }, () => {
  let nav;
  before(async () => { nav = await abrirNavegador(); });
  after(() => nav && nav.fechar());
  const TAB = 'PaymobiFin - Dúvidas e esclarecimentos';
  const ia = (pedido, responde) => responde({ tabulacao: 'PaymobiFin - Dúvidas e esclarecimentos', solicitacao: 'Dúvida sobre o boleto', observacoes: 'Orientado', tipo_atendimento: 'Cliente', nome_cliente: '' });
  const msgs = [{ texto: 'Oi, uma dúvida antiga', quando: '9 outubro, 2026 16:41' }, { texto: 'Bom dia, dúvida no boleto', quando: '7 dezembro, 2026 09:05' }, { texto: '>Bom dia! Vou verificar.', quando: 'Atendente - 7 dezembro, 2026 09:20' }, { texto: 'Obrigado', quando: '8 dezembro, 2026 08:40' }];
  const abrir = (dados = {}, conversas = [conversa('Contato A', '5511900000001', msgs)]) => nav.pagina({ conversas, clientes: [cliente('10101')], dados: { geminiChave: 'chave-ficticia-0001', ...dados }, cenario: { ia } });
  const botao = (p, nome) => p.ate(x => { const b = [...document.querySelectorAll('button')].find(y => y.textContent.trim().startsWith(x)); if (b) b.click(); return !!b; }, nome);
  const copiado = async p => { await botao(p, 'Copiar linhas da planilha'); return (await p.ate(() => teste.copiados[0])).split('\n').map(l => l.split('\t')); };

  test('da análise à cópia: a data (B) é a do dia em que o cliente chamou, Horário na M, Tipo na N', async () => {
    const p = await abrir();
    try {
      await p.na(() => { window.confirm = () => true; teste.abrir(0); });
      await p.ate(() => { const b = [...document.querySelectorAll('button')].find(x => /Analisar \(IA\)/.test(x.textContent) && x.offsetHeight); if (b) b.click(); return !!b; });
      await p.ate(() => { const r = teste.dados.rdAnalises; return r && r.itens.length === 1 && r.itens[0].tabulacao; });
      const item = await p.na(() => teste.dados.rdAnalises.itens[0]);
      assert.equal(item.horario, '09:05'); assert.equal(item.data, '07/12/2026');
      await p.ate(() => document.querySelector('#mf-rd').textContent.includes('chamou em 07/12/2026 às 09:05'));   // o painel pode estar recolhido
      // a conversa saiu da lista do RD: "incluir na planilha" monta a linha pela mesma função do "2. Encerrar marcados"
      await p.na(() => { const r = teste.dados.rdAnalises; r.itens[0].sumiu = true; r.itens[0].marcado = false; const s = [...document.querySelectorAll('select')].find(x => x.title.includes('coluna N')); s.dispatchEvent(new Event('change')); });
      await botao(p, 'Já foi encerrada');
      const [linha, ...mais] = await copiado(p);
      assert.deepEqual(mais, []); assert.equal(linha.length, 14);
      assert.deepEqual([linha[1], linha[9], linha[11], linha[12], linha[13]], ['07/12/2026', 'RD', TAB, '09:05', 'Cliente']);
      assert.deepEqual(await p.na(() => teste.erros), []);
    } finally { await p.fechar(); }
  });

  test('linha do dia gravada antes da coluna nova (13 colunas) sai com N/A na M e o Tipo na N', async () => {
    const antiga = ['11900000001', '07/12/2026', 'N/A', 'Dúvida', 'N/A', 'Contato A', 'N/A', 'N/A', 'N/A', 'RD', 'N/A', TAB, 'Lojista'], nova = [...antiga.slice(0, 12), '10:33', 'Cliente'];
    const p = await abrir({ rdLinhas: { dia: new Date().toLocaleDateString('pt-BR'), linhas: [{ cols: antiga, copiada: false }, { cols: nova, copiada: false }] } });
    try {
      assert.deepEqual(await copiado(p), [[...antiga.slice(0, 12), 'N/A', 'Lojista'], nova]);
      assert.deepEqual(await p.na(() => teste.dados.rdLinhas.linhas.map(x => [x.cols.length, x.copiada])), [[14, true], [14, true]]);
    } finally { await p.fechar(); }
  });

  /* ---- a virada do dia: nada some até o "Limpar lista" ---- */
  const ANTES = '01/12/2026', HOJE = new Date().toLocaleDateString('pt-BR');
  const cols = nome => ['11900000001', ANTES, 'N/A', 'Dúvida', 'N/A', nome, 'N/A', 'N/A', 'N/A', 'RD', 'N/A', TAB, '10:33', 'Cliente'];
  const item = extra => ({ chave: 'contato a', nome: 'Contato A', etiquetas: [], marcado: true, motivo: 'cadeado', telefone: '5511900000001', tabulacao: TAB, solicitacao: 'Dúvida', observacoes: 'N/A', tipo: 'Cliente', nomeCliente: 'Contato A', data: ANTES, horario: '10:33', ultimaCliente: +new Date(2026, 11, 8, 8, 40), ...extra });
  const guardado = p => p.na(() => ({ itens: (teste.dados.rdAnalises || { itens: [] }).itens, linhas: ((teste.dados.rdLinhas || {}).linhas || []).map(x => ({ dia: teste.dados.rdLinhas.dia, ...x })) }));
  const status = (p, t) => p.ate(x => document.querySelector('#mf-rd').textContent.includes(x), t);
  // RD falso: Encerrar abre a janela com as categorias; confirmar fecha a janela e tira a conversa da lista
  const janelaDoRD = p => p.na(tab => {
    window.confirm = m => { (teste.perguntas ||= []).push(m); return true; };
    document.addEventListener('click', ev => {
      if (!ev.target.closest('[data-front-hub] button[aria-label=Encerrar]')) return;
      const d = document.createElement('div'); d.setAttribute('role', 'dialog');
      d.innerHTML = '<h2>Encerrar atendimento</h2><div role="combobox" aria-expanded="true">Categoria</div><div role="option"></div><button>Encerrar</button>';
      d.querySelector('[role=option]').textContent = tab;
      d.querySelector('button').onclick = () => { teste.encerrou = (teste.encerrou || 0) + 1; d.remove(); [...document.querySelectorAll('[data-testid=calls-list] > div')].find(x => x.textContent.includes('Contato A')).remove(); };
      document.body.append(d);
    });
  }, TAB);
  async function com(dados, fazer, conversas) {
    const p = await abrir(dados, conversas);
    try { await janelaDoRD(p); await botao(p, '🔒 Encerrar com IA'); await fazer(p); assert.deepEqual(await p.na(() => teste.erros), []); assert.deepEqual(p.rede, []); } finally { await p.fechar(); }
  }

  test('linhas de outro dia continuam: copia só as novas, mantém todas e só o "Limpar lista" apaga', () =>
    com({ rdLinhas: { dia: ANTES, linhas: [{ cols: cols('Já copiada'), copiada: true }, { cols: cols('Esquecida'), copiada: false }] } }, async p => {
      await p.ate(() => [...document.querySelectorAll('button')].some(b => b.textContent === 'Copiar linhas da planilha (1 nova)'));
      assert.deepEqual(await copiado(p), [cols('Esquecida')]);
      assert.deepEqual((await guardado(p)).linhas.map(x => [x.cols[5], x.copiada, x.dia]), [['Já copiada', true, ANTES], ['Esquecida', true, ANTES]]);
      await botao(p, 'Copiar linhas da planilha'); await p.ate(() => teste.copiados.length === 2);   // nada novo: pergunta, dizendo quantas e de quando
      assert.match(await p.na(() => teste.perguntas[0]), /TODAS as 2 linhas guardadas \(de 01\/12\/2026\)/);
      await botao(p, 'Limpar lista');
      assert.deepEqual(await guardado(p), { itens: [], linhas: [] });
    }));

  test('analisada em outro dia, sem mensagem nova do cliente: encerra, e a linha se junta às guardadas', () =>
    com({ rdAnalises: { dia: ANTES, itens: [item()] }, rdLinhas: { dia: ANTES, linhas: [{ cols: cols('Esquecida'), copiada: false }] } }, async p => {
      await status(p, 'analisada em ' + ANTES);
      await botao(p, '2. Encerrar marcados'); await status(p, 'Encerrados: 1');
      const g = await guardado(p);
      assert.equal(await p.na(() => teste.encerrou), 1);
      assert.deepEqual(g.linhas.map(x => [x.cols[5], x.dia]), [['Esquecida', ANTES], ['Contato A', HOJE]]);
      assert.deepEqual([g.itens[0].encerrado, g.itens[0].dia], [true, HOJE]);
    }));

  for (const [caso, ultimaCliente, aviso] of [['o cliente escreveu depois', +new Date(2026, 11, 7, 9, 5), 'o cliente escreveu depois da análise de ' + ANTES], ['análise de versão anterior', undefined, 'é de uma versão anterior']])
    test('analisada em outro dia, ' + caso + ': não encerra e pede outra análise', () =>
      com({ rdAnalises: { dia: ANTES, itens: [item({ ultimaCliente })] } }, async p => {
        await botao(p, '2. Encerrar marcados'); await status(p, 'Encerrados: 0 · com erro: 1');
        const g = await guardado(p);
        assert.equal(await p.na(() => teste.encerrou || 0), 0); assert.deepEqual(g.linhas, []);
        assert.ok(g.itens[0].erro.includes(aviso), g.itens[0].erro); assert.equal(g.itens[0].marcado, false);
      }));

  for (const [caso, extra] of [['encerrada', { encerrado: true, marcado: false }], ['que saiu da lista do RD', { sumiu: true, marcado: false }]])
    test('contato com conversa ' + caso + ' em outro dia volta à lista: é analisado de novo, sem perder a linha guardada', () =>
      com({ rdAnalises: { dia: ANTES, itens: [item(extra)] }, rdLinhas: { dia: ANTES, linhas: [{ cols: cols('Contato A'), copiada: false }] } }, async p => {
        await p.na(() => { document.querySelector('[data-testid=calls-list] span').textContent = '08/12/2026'; });   // parada há mais de 24 h
        await botao(p, '1. Analisar'); await status(p, 'Análise concluída. 1 prontos para encerrar');
        const g = await guardado(p);
        assert.deepEqual(g.itens.map(x => [x.chave, x.dia, !!x.encerrado, !!x.sumiu, x.data, x.horario]), [['contato a', HOJE, false, false, '07/12/2026', '09:05']]);
        assert.deepEqual(g.linhas.map(x => x.dia), [ANTES]);
      }));

  test('encerrada hoje: "1. Analisar" não analisa de novo', () =>
    com({ rdAnalises: { dia: HOJE, itens: [item({ encerrado: true, marcado: false })] } }, async p => {
      await p.na(() => { document.querySelector('[data-testid=calls-list] span').textContent = '08/12/2026'; });
      await botao(p, '1. Analisar'); await status(p, 'Nenhum atendimento vencido novo para analisar');
      assert.equal(await p.na(() => teste.pedidos.filter(x => /:generateContent$/.test(x.rota)).length), 0);
    }));
});
