const { app, prepararBanco, simulado, novoId } = require('./ambiente.cts');
const { test } = require('node:test');
const assert = require('node:assert/strict');

// Os testes rodam em sequência e compartilham o mesmo banco em memória
let db: any;
const cfg = app('src/features/configuracoes/repo.ts');
const t = app('src/features/treinos/repo.ts');
const s = app('src/features/treinos/sessoes.ts');
const series = app('src/features/treinos/series.ts');
const h = app('src/features/hidratacao/repo.ts');
const al = app('src/features/alimentacao/repo.ts');
const bk = app('src/features/perfil/backup.ts');
const datas = app('src/lib/datas.ts');
const { sessoes } = app('src/db/schema.ts');
const { eq } = app('node_modules/drizzle-orm');

const ids: Record<string, string> = {};
const hoje = () => datas.diaLocal();
const ex = (nome: string, extra = {}) => ({
  nome,
  seriesAlvo: 4,
  repsAlvo: '8-12',
  cargaAlvoKg: 60,
  descansoSeriesS: 90,
  descansoAposS: 120,
  ...extra,
});

test('migração cria as tabelas', async () => {
  db = await prepararBanco();
});

test('configurações: padrões e upsert', async () => {
  assert.equal((await cfg.lerConfiguracoes()).metaAguaMl, 2500);
  await cfg.salvarConfiguracoes({ metaAguaMl: 3000, nomeUsuario: 'Bruno' });
  await cfg.salvarConfiguracoes({ metaAguaMl: 3200 });
  const c = await cfg.lerConfiguracoes();
  assert.equal(c.metaAguaMl, 3200);
  assert.equal(c.nomeUsuario, 'Bruno');
  assert.equal(c.copoMl, 250);
});

test('treinos: contagem de exercícios e catálogo sem duplicata', async () => {
  ids.a = await t.criarTreino('Treino A');
  ids.b = await t.criarTreino('Treino B');
  ids.c = await t.criarTreino('Treino C');
  await t.salvarExercicioNaFicha(ids.a, ex('Supino Reto'));
  await t.salvarExercicioNaFicha(ids.a, ex('Remada curvada', { cargaAlvoKg: null }));
  await t.salvarExercicioNaFicha(ids.a, ex('Agachamento'));
  await t.salvarExercicioNaFicha(ids.b, ex('  supino   RETO '));
  const lista = await t.listarTreinos();
  assert.deepEqual(
    lista.map((x: any) => [x.nome, x.totalExercicios]),
    [['Treino A', 3], ['Treino B', 1], ['Treino C', 0]],
  );
  assert.equal((await t.listarCatalogo()).length, 3);
});

test('ficha: mover, editar e remover exercícios', async () => {
  let ficha = await t.listarExerciciosDaFicha(ids.a);
  assert.deepEqual(ficha.map((e: any) => e.nome), ['Supino Reto', 'Remada curvada', 'Agachamento']);
  assert.equal(ficha[1].cargaAlvoKg, null);
  await t.moverExercicioNaFicha(ids.a, ficha[2].id, -1);
  await t.moverExercicioNaFicha(ids.a, ficha[0].id, -1); // já é o primeiro
  ficha = await t.listarExerciciosDaFicha(ids.a);
  assert.deepEqual(ficha.map((e: any) => e.nome), ['Supino Reto', 'Agachamento', 'Remada curvada']);
  await t.salvarExercicioNaFicha(ids.a, ex('Agachamento livre', { seriesAlvo: 5 }), ficha[1].id);
  await t.removerExercicioDaFicha(ficha[2].id);
  ficha = await t.listarExerciciosDaFicha(ids.a);
  assert.deepEqual(ficha.map((e: any) => [e.nome, e.seriesAlvo]), [['Supino Reto', 4], ['Agachamento livre', 5]]);
});

test('treinos: mover e renomear', async () => {
  await t.moverTreino(ids.c, -1);
  assert.deepEqual((await t.listarTreinos()).map((x: any) => x.nome), ['Treino A', 'Treino C', 'Treino B']);
  await t.moverTreino(ids.c, 1);
  await t.renomearTreino(ids.c, 'Treino C — pernas');
  assert.equal((await t.buscarTreino(ids.c)).nome, 'Treino C — pernas');
});

test('sessões: rodízio, retomada e treino sem séries', async () => {
  assert.equal((await s.buscarProximoTreino()).nome, 'Treino A');
  const s1 = await s.iniciarOuRetomarSessao(ids.a);
  const [primeiro] = await t.listarExerciciosDaFicha(ids.a);
  await series.registrarSerie({
    sessaoId: s1.id, exercicioId: primeiro.exercicioId, treinoExercicioId: primeiro.id,
    numeroSerie: 1, cargaKg: 60, repeticoes: 10,
  });
  assert.equal(await s.encerrarSessao(s1.id), 'concluida');
  const prox = await s.buscarProximoTreino();
  assert.equal(prox.nome, 'Treino B');
  assert.ok(prox.duracaoEstimadaMin > 0);

  const s2 = await s.iniciarOuRetomarSessao(ids.b);
  assert.equal(s2.retomada, false);
  const retomada = await s.iniciarOuRetomarSessao(ids.b); // pausou e voltou
  assert.equal(retomada.id, s2.id);
  assert.equal(retomada.retomada, true);
  assert.equal((await s.buscarSessaoAberta()).nomeTreino, 'Treino B');

  const s3 = await s.iniciarOuRetomarSessao(ids.c); // começar outro encerra o pausado
  const [pausada] = await db.select().from(sessoes).where(eq(sessoes.id, s2.id));
  assert.equal(pausada.status, 'cancelada', 'sem séries, não conta');
  assert.equal(await s.encerrarSessao(s3.id), 'cancelada');
  assert.equal(await s.buscarSessaoAberta(), null);
  assert.equal((await s.buscarProximoTreino()).nome, 'Treino B', 'cancelada não avança o rodízio');
});

test('resumo da semana e sequência de semanas', async () => {
  const segPassada = datas.deslocarDias(datas.inicioDaSemana(), -7);
  for (const d of [0, 1, 3, 5]) {
    const quando = datas.deslocarDias(segPassada, d).getTime() + 10 * 3600e3;
    await db.insert(sessoes).values({
      id: novoId(), treinoId: ids.a, status: 'concluida', iniciadaEm: quando, finalizadaEm: quando + 3600e3,
    });
  }
  let resumo = await s.buscarResumoSemana(4);
  assert.equal(resumo.total, 1);
  assert.equal(resumo.sequenciaSemanas, 1);
  resumo = await s.buscarResumoSemana(1);
  assert.equal(resumo.sequenciaSemanas, 2);
  assert.deepEqual(resumo.diasTreinados, [hoje()]);
});

test('hidratação: registrar, desfazer e totais por dia', async () => {
  await h.registrarAgua(250);
  await h.registrarAgua(500);
  await h.registrarAgua(250);
  const regs = await h.listarRegistrosAgua(hoje());
  assert.equal(regs.length, 3);
  await h.desfazerRegistroAgua(regs.find((r: any) => r.quantidadeMl === 500).id);
  const totais = await h.totaisAguaPorDia([hoje(), '2000-01-01']);
  assert.equal(totais[hoje()], 500);
  assert.equal(totais['2000-01-01'], undefined);
});

test('alimentação: editar mantém o horário', async () => {
  await al.salvarRefeicao({ nome: 'Almoço', itens: 'arroz, frango' });
  let refs = await al.listarRefeicoes(hoje());
  const horario = refs[0].registradoEm;
  await new Promise((r) => setTimeout(r, 5));
  await al.salvarRefeicao({ nome: 'Almoço', itens: 'arroz, frango, salada' }, refs[0].id);
  refs = await al.listarRefeicoes(hoje());
  assert.equal(refs[0].itens, 'arroz, frango, salada');
  assert.equal(refs[0].registradoEm, horario);
  await al.excluirRefeicao(refs[0].id);
  assert.equal((await al.listarRefeicoes(hoje())).length, 0);
});

test('backup: exportar e restaurar substitui tudo', async () => {
  await bk.exportarBackup();
  const antes = await t.listarTreinos();
  await t.excluirTreino(ids.a);
  await h.registrarAgua(1000);
  const backup = await bk.escolherBackup();
  bk.restaurarBackup(backup);
  assert.deepEqual(await t.listarTreinos(), antes);
  assert.equal((await h.totaisAguaPorDia([hoje()]))[hoje()], 500);
  assert.equal((await cfg.lerConfiguracoes()).nomeUsuario, 'Bruno');

  const valido = simulado.arquivoBackup;
  simulado.arquivoBackup = '{"app":"outro"}';
  await assert.rejects(bk.escolherBackup(), /não é um backup/);
  simulado.arquivoBackup = 'lixo';
  await assert.rejects(bk.escolherBackup(), /JSON válido/);

  // Falha no meio da restauração: a transação desfaz tudo
  const ruim = JSON.parse(valido);
  ruim.tabelas.treinoExercicios.push({
    id: 'x', treinoId: 'inexistente', exercicioId: 'y', ordem: 0, seriesAlvo: 1, repsAlvo: '1',
    descansoSeriesS: 0, descansoAposS: 0, criadoEm: 0, atualizadoEm: 0,
  });
  assert.throws(() => bk.restaurarBackup(ruim));
  assert.deepEqual(await t.listarTreinos(), antes);
});
