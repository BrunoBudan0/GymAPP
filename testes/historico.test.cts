const { app, prepararBanco } = require('./ambiente.cts');
const { test } = require('node:test');
const assert = require('node:assert/strict');

const logica = app('src/features/historico/logica.ts');
const hist = app('src/features/historico/repo.ts');
const t = app('src/features/treinos/repo.ts');
const s = app('src/features/treinos/sessoes.ts');
const sr = app('src/features/treinos/series.ts');
const al = app('src/features/alimentacao/repo.ts');
const datas = app('src/lib/datas.ts');

// ---------- Regras puras ----------

test('1RM estimado (Epley)', () => {
  assert.equal(logica.umRmEstimado(100, 1), 100);
  assert.equal(logica.umRmEstimado(100, 10), 133.5); // 133,33 arredondado para 0,5
  assert.equal(logica.umRmEstimado(60, 0), 0);
});

test('agruparEvolucao: por sessão, em ordem, com recordes', () => {
  const serie = (sessaoId: string, cargaKg: number | null, repeticoes: number, concluidaEm: number) =>
    ({ sessaoId, cargaKg, repeticoes, concluidaEm });
  const { sessoes, recordes } = logica.agruparEvolucao([
    serie('s2', 65, 6, 2000), serie('s1', 60, 10, 1000), serie('s1', 60, 8, 1100),
    serie('s2', 65, 8, 1900), serie('s3', null, 12, 3000),
  ]);
  assert.deepEqual(sessoes.map((x: any) => x.sessaoId), ['s1', 's2', 's3']);
  assert.equal(sessoes[0].volume, 1080);
  assert.equal(sessoes[1].cargaMax, 65);
  assert.equal(sessoes[1].repsNaCargaMax, 8, 'empate na carga: vale a série com mais reps');
  assert.equal(sessoes[2].cargaMax, null, 'sem carga');
  assert.deepEqual(recordes.cargaMax, { cargaKg: 65, repeticoes: 8, data: 1900 });
  assert.deepEqual(recordes.volume, { valor: 1080, data: 1000 }, 's1 (60×10 + 60×8) tem mais volume que s2');
  assert.equal(recordes.umRm.valor, logica.umRmEstimado(65, 8));
});

test('agruparPorMes', () => {
  const grupos = logica.agruparPorMes(
    [new Date(2026, 9, 3).getTime(), new Date(2026, 9, 1).getTime(), new Date(2026, 8, 28).getTime()],
    (x: number) => x,
  );
  assert.deepEqual(grupos.map((g: any) => [g.titulo, g.itens.length]), [['OUTUBRO 2026', 2], ['SETEMBRO 2026', 1]]);
});

// ---------- Banco ----------

let ficha: any[];
let treinoId: string;
const sessaoIds: string[] = [];

async function fazerTreino(cargas: [number, number][]) {
  const sessao = await s.iniciarOuRetomarSessao(treinoId);
  for (const [i, [cargaKg, repeticoes]] of cargas.entries()) {
    await sr.registrarSerie({
      sessaoId: sessao.id, exercicioId: ficha[0].exercicioId, treinoExercicioId: ficha[0].id,
      numeroSerie: i + 1, cargaKg, repeticoes,
    });
    await new Promise((r) => setTimeout(r, 2));
  }
  await s.encerrarSessao(sessao.id);
  sessaoIds.push(sessao.id);
  return sessao.id;
}

test('prepara três treinos', async () => {
  await prepararBanco();
  treinoId = await t.criarTreino('Treino A');
  await t.salvarExercicioNaFicha(treinoId, {
    nome: 'Supino', seriesAlvo: 2, repsAlvo: '10', cargaAlvoKg: 60, descansoSeriesS: 60, descansoAposS: 60,
  });
  ficha = await t.listarExerciciosDaFicha(treinoId);
  await fazerTreino([[60, 10], [60, 9]]);
  await fazerTreino([[62.5, 8], [62.5, 8]]);
  await fazerTreino([[65, 5], [60, 10]]);
  // um treino sem séries não aparece no histórico
  const vazio = await s.iniciarOuRetomarSessao(treinoId);
  await s.encerrarSessao(vazio.id);
});

test('histórico: lista com totais, do mais recente ao mais antigo', async () => {
  const lista = await hist.listarSessoesConcluidas();
  assert.equal(lista.length, 3);
  assert.deepEqual(lista.map((x: any) => x.id), [...sessaoIds].reverse());
  assert.equal(lista[0].totalSeries, 2);
  assert.equal(lista[0].volume, 65 * 5 + 60 * 10);
  assert.equal(lista[0].nomeTreino, 'Treino A');
});

test('detalhe da sessão agrupa por exercício', async () => {
  const detalhe = await hist.buscarDetalheSessao(sessaoIds[1]);
  assert.equal(detalhe.grupos.length, 1);
  assert.equal(detalhe.grupos[0].nome, 'Supino');
  assert.deepEqual(detalhe.grupos[0].series.map((x: any) => x.cargaKg), [62.5, 62.5]);
  assert.equal(await hist.buscarDetalheSessao('nao-existe'), null);
});

test('evolução do exercício e recorde de carga', async () => {
  const evolucao = await hist.buscarEvolucaoExercicio(ficha[0].exercicioId);
  assert.equal(evolucao.exercicio.nome, 'Supino');
  assert.deepEqual(evolucao.sessoes.map((x: any) => x.cargaMax), [60, 62.5, 65]);
  assert.equal(evolucao.recordes.cargaMax.cargaKg, 65);
  assert.equal(await hist.buscarRecordeCarga(ficha[0].exercicioId), 65);
  assert.equal(await hist.buscarRecordeCarga(ficha[0].exercicioId, sessaoIds[2]), 62.5, 'ignora a sessão atual');

  const [comHistorico] = await hist.listarExerciciosComHistorico();
  assert.equal(comHistorico.totalSessoes, 3);
  assert.equal(comHistorico.cargaMax, 65);
});

test('excluir sessão tira do histórico, dos recordes e do rodízio', async () => {
  await hist.excluirSessao(sessaoIds[2]);
  assert.equal((await hist.listarSessoesConcluidas()).length, 2);
  assert.equal(await hist.buscarRecordeCarga(ficha[0].exercicioId), 62.5);
  assert.equal((await hist.listarExerciciosComHistorico())[0].totalSessoes, 2);
  assert.equal((await sr.buscarUltimaExecucao(ficha[0].exercicioId)).sessaoId, sessaoIds[1]);
  assert.equal((await s.buscarResumoSemana(1)).total, 1, 'os dois restantes foram hoje: 1 dia');
});

test('refeição registrada num dia anterior', async () => {
  const ontem = datas.diaLocal(datas.deslocarDias(new Date(), -1));
  await al.salvarRefeicao({ nome: 'Jantar', itens: 'sopa' }, undefined, ontem);
  const lista = await al.listarRefeicoes(ontem);
  assert.equal(lista.length, 1);
  assert.equal(datas.diaLocal(lista[0].registradoEm), ontem);
  assert.equal((await al.listarRefeicoes(datas.diaLocal())).length, 0);
});
