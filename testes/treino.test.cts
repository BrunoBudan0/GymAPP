const { app, prepararBanco, novoId } = require('./ambiente.cts');
const { test } = require('node:test');
const assert = require('node:assert/strict');

const logica = app('src/features/treinos/logica.ts');
const datas = app('src/lib/datas.ts');
const t = app('src/features/treinos/repo.ts');
const s = app('src/features/treinos/sessoes.ts');
const sr = app('src/features/treinos/series.ts');
const { sessoes, seriesRealizadas } = app('src/db/schema.ts');
const { eq } = app('node_modules/drizzle-orm');

// ---------- Regras puras ----------

test('primeiroNumero lê o início da faixa', () => {
  assert.equal(logica.primeiroNumero('8-12'), 8);
  assert.equal(logica.primeiroNumero('10'), 10);
  assert.equal(logica.primeiroNumero('até a falha'), null);
});

test('sugerirSerie: série anterior > última vez > alvo da ficha', () => {
  const base = { cargaAlvoKg: 50, repsAlvo: '8-12' };
  assert.deepEqual(
    logica.sugerirSerie({ ...base, numeroSerie: 1, feitasAgora: [], ultimaVez: null }),
    { cargaKg: 50, repeticoes: 8 },
  );
  const ultimaVez = [{ cargaKg: 60, repeticoes: 10 }, { cargaKg: 62.5, repeticoes: 8 }];
  assert.deepEqual(
    logica.sugerirSerie({ ...base, numeroSerie: 2, feitasAgora: [], ultimaVez }),
    { cargaKg: 62.5, repeticoes: 8 },
    'mesma série da última vez',
  );
  assert.deepEqual(
    logica.sugerirSerie({ ...base, numeroSerie: 4, feitasAgora: [], ultimaVez }),
    { cargaKg: 62.5, repeticoes: 8 },
    'última vez teve menos séries: repete a última',
  );
  assert.deepEqual(
    logica.sugerirSerie({ ...base, numeroSerie: 2, feitasAgora: [{ cargaKg: 65, repeticoes: 9 }], ultimaVez }),
    { cargaKg: 65, repeticoes: 9 },
    'o que acabou de fazer vence',
  );
});

test('resumirSeries', () => {
  assert.equal(logica.resumirSeries([]), '');
  assert.equal(
    logica.resumirSeries([{ cargaKg: 60, repeticoes: 10 }, { cargaKg: 60, repeticoes: 8 }]),
    '60 kg × 10, 8',
  );
  assert.equal(
    logica.resumirSeries([{ cargaKg: 60, repeticoes: 10 }, { cargaKg: 62.5, repeticoes: 8 }]),
    '60×10 · 62,5×8',
  );
  assert.equal(logica.resumirSeries([{ cargaKg: null, repeticoes: 12 }, { cargaKg: null, repeticoes: 9 }]), '12, 9 reps');
  assert.equal(logica.volume([{ cargaKg: 60, repeticoes: 10 }, { cargaKg: null, repeticoes: 12 }]), 600);
});

test('posicaoDeRetomada', () => {
  const ficha = [{ id: 'a', seriesAlvo: 3 }, { id: 'b', seriesAlvo: 2 }, { id: 'c', seriesAlvo: 2 }];
  const serie = (treinoExercicioId: string, concluidaEm: number) => ({ treinoExercicioId, concluidaEm });
  assert.equal(logica.posicaoDeRetomada(ficha, []), 0);
  assert.equal(logica.posicaoDeRetomada(ficha, [serie('a', 1), serie('a', 2)]), 0, 'a incompleto');
  assert.equal(logica.posicaoDeRetomada(ficha, [serie('a', 1), serie('a', 2), serie('a', 3)]), 1, 'a completo');
  assert.equal(logica.posicaoDeRetomada(ficha, [serie('a', 1), serie('c', 2)]), 2, 'pulou b: continua em c');
  assert.equal(logica.posicaoDeRetomada(ficha, [serie('c', 1), serie('c', 2)]), 2, 'tudo feito: fica no último');
  assert.equal(logica.posicaoDeRetomada(ficha, [serie('removido', 1)]), 0, 'série de exercício fora da ficha');
});

test('quandoRelativo', () => {
  const ref = new Date(2026, 9, 4, 9, 0);
  assert.equal(datas.quandoRelativo(new Date(2026, 9, 4, 1, 0).getTime(), ref), 'hoje');
  assert.equal(datas.quandoRelativo(new Date(2026, 9, 3, 23, 0).getTime(), ref), 'ontem');
  assert.equal(datas.quandoRelativo(new Date(2026, 9, 1, 12, 0).getTime(), ref), 'há 3 dias');
});

// ---------- Séries e sessões no banco ----------

let db: any;
const ids: Record<string, any> = {};

test('prepara banco e treino', async () => {
  db = await prepararBanco();
  ids.treino = await t.criarTreino('Treino A');
  await t.salvarExercicioNaFicha(ids.treino, {
    nome: 'Supino', seriesAlvo: 3, repsAlvo: '10', cargaAlvoKg: 60, descansoSeriesS: 90, descansoAposS: 120,
  });
  [ids.supino] = await t.listarExerciciosDaFicha(ids.treino);
});

const registrar = (sessaoId: string, cargaKg: number | null, repeticoes: number, numeroSerie = 1) =>
  sr.registrarSerie({
    sessaoId, exercicioId: ids.supino.exercicioId, treinoExercicioId: ids.supino.id,
    numeroSerie, cargaKg, repeticoes,
  });

test('séries: registrar, corrigir, apagar e "última vez"', async () => {
  const s1 = await s.iniciarOuRetomarSessao(ids.treino);
  await registrar(s1.id, 60, 10, 1);
  await new Promise((r) => setTimeout(r, 3));
  const errada = await registrar(s1.id, 600, 10, 2);
  await sr.atualizarSerie(errada, { cargaKg: 62.5, repeticoes: 8 });
  await new Promise((r) => setTimeout(r, 3));
  const extra = await registrar(s1.id, 62.5, 6, 3);
  await sr.excluirSerie(extra);
  assert.deepEqual(
    (await sr.listarSeriesDaSessao(s1.id)).map((x: any) => [x.cargaKg, x.repeticoes]),
    [[60, 10], [62.5, 8]],
  );
  await s.encerrarSessao(s1.id);

  const s2 = await s.iniciarOuRetomarSessao(ids.treino);
  assert.equal(s2.retomada, false);
  await registrar(s2.id, 65, 5);
  const ultima = await sr.buscarUltimaExecucao(ids.supino.exercicioId, s2.id);
  assert.equal(ultima.sessaoId, s1.id, 'ignora a sessão atual');
  assert.deepEqual(ultima.series, [{ cargaKg: 60, repeticoes: 10 }, { cargaKg: 62.5, repeticoes: 8 }]);
  await s.encerrarSessao(s2.id);

  // Sessão excluída (histórico, passo 5) deixa de ser "última vez"
  await db.update(sessoes).set({ excluidoEm: Date.now() }).where(eq(sessoes.id, s2.id));
  assert.equal((await sr.buscarUltimaExecucao(ids.supino.exercicioId)).sessaoId, s1.id);
});

test('renomear no catálogo mantém o histórico', async () => {
  await t.renomearExercicio(ids.supino.exercicioId, 'Supino reto com barra');
  const [renomeado] = await t.listarExerciciosDaFicha(ids.treino);
  assert.equal(renomeado.nome, 'Supino reto com barra');
  assert.equal(renomeado.exercicioId, ids.supino.exercicioId);
  assert.ok(await sr.buscarUltimaExecucao(renomeado.exercicioId));
});

test('sessões abandonadas: antigas fecham, recentes podem ser retomadas', async () => {
  const treze = Date.now() - 13 * 3600e3;
  const antigaComSeries = novoId();
  const antigaVazia = novoId();
  await db.insert(sessoes).values([
    { id: antigaComSeries, treinoId: ids.treino, status: 'em_andamento', iniciadaEm: treze },
    { id: antigaVazia, treinoId: ids.treino, status: 'em_andamento', iniciadaEm: treze - 1000 },
  ]);
  await db.insert(seriesRealizadas).values({
    id: novoId(), sessaoId: antigaComSeries, exercicioId: ids.supino.exercicioId, treinoExercicioId: ids.supino.id,
    numeroSerie: 1, cargaKg: 60, repeticoes: 10, concluidaEm: treze + 600e3,
  });
  const recente = await s.iniciarOuRetomarSessao(ids.treino);
  assert.equal(recente.retomada, false, 'sessão com mais de 12 h não é retomada');

  // iniciar já fecha todas as outras; simula o app abrindo com uma antiga pendente
  await db.update(sessoes).set({ status: 'em_andamento' }).where(eq(sessoes.id, antigaComSeries));
  await s.fecharSessoesAbandonadas({ apenasAntigas: true });
  const [fechada] = await db.select().from(sessoes).where(eq(sessoes.id, antigaComSeries));
  assert.equal(fechada.status, 'concluida');
  assert.equal(fechada.finalizadaEm, treze + 600e3, 'termina na hora da última série');
  const [vazia] = await db.select().from(sessoes).where(eq(sessoes.id, antigaVazia));
  assert.equal(vazia.status, 'cancelada');
  assert.equal((await s.buscarSessaoAberta()).id, recente.id, 'a recente continua aberta');
});
