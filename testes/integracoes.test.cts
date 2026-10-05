const { app, prepararBanco, simulado, novoId } = require('./ambiente.cts');
const { test } = require('node:test');
const assert = require('node:assert/strict');

const lembretes = app('src/features/hidratacao/lembretes.ts');
const cfg = app('src/features/configuracoes/repo.ts');
const h = app('src/features/hidratacao/repo.ts');
const t = app('src/features/treinos/repo.ts');
const s = app('src/features/treinos/sessoes.ts');
const dados = app('src/integracoes/widgets/dados.ts');
const { anelSvg, barrasSvg } = app('src/integracoes/widgets/estilo.ts');
const historicoLogica = app('src/features/historico/logica.ts');
const { sessoes, seriesRealizadas } = app('src/db/schema.ts');
const { tratarRespostaNotificacao } = app('src/integracoes/respostasNotificacao.ts');
const datas = app('src/lib/datas.ts');

const horas = (lista: Date[]) => lista.map((d) => `${d.getDate()}/${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`);

test('horários dos lembretes: só os futuros, por alguns dias', () => {
  const agora = new Date(2026, 9, 4, 9, 30);
  const lista = lembretes.calcularHorariosLembrete({ inicio: 8, fim: 22, intervaloH: 2 }, agora, 2);
  assert.deepEqual(horas(lista), [
    '4/10:00', '4/12:00', '4/14:00', '4/16:00', '4/18:00', '4/20:00', '4/22:00',
    '5/8:00', '5/10:00', '5/12:00', '5/14:00', '5/16:00', '5/18:00', '5/20:00', '5/22:00',
  ]);
  assert.deepEqual(lembretes.calcularHorariosLembrete({ inicio: 8, fim: 22, intervaloH: 0 }, agora), []);
  assert.deepEqual(lembretes.calcularHorariosLembrete({ inicio: 22, fim: 8, intervaloH: 2 }, agora), []);
  assert.equal(
    lembretes.calcularHorariosLembrete({ inicio: 8, fim: 22, intervaloH: 3 }, new Date(2026, 9, 4, 23, 0), 1).length,
    0,
    'depois do último horário de hoje, nada para hoje',
  );
});

let db: any;
test('prepara banco', async () => {
  db = await prepararBanco();
});

test('lembretes: desligados não agendam; ligados agendam com botão e param ao bater a meta', async () => {
  simulado.agendadas = [{ identifier: 'fim-do-descanso', content: {}, trigger: {} }];
  await lembretes.reagendarLembretesAgua();
  assert.deepEqual(simulado.agendadas.map((n: any) => n.identifier), ['fim-do-descanso']);

  await cfg.salvarConfiguracoes({ lembreteAguaAtivo: true, lembreteAguaInicio: 0, lembreteAguaFim: 23, lembreteAguaIntervaloH: 1, metaAguaMl: 2000 });
  await lembretes.reagendarLembretesAgua();
  const agua = simulado.agendadas.filter((n: any) => n.identifier.startsWith('agua-'));
  assert.ok(agua.length > 24, 'hoje (restante) + próximos dias');
  assert.equal(agua[0].content.categoryIdentifier, 'agua');
  assert.equal(agua[0].trigger.channelId, 'lembretes');
  assert.ok(simulado.agendadas.some((n: any) => n.identifier === 'fim-do-descanso'), 'não mexe nas outras notificações');

  const hoje = datas.diaLocal();
  const deHoje = () =>
    simulado.agendadas.filter((n: any) => n.identifier.startsWith('agua-') && datas.diaLocal(n.trigger.date) === hoje);
  await h.registrarAgua(2000);
  await lembretes.reagendarLembretesAgua();
  assert.equal(deHoje().length, 0, 'meta batida: sem lembretes hoje');
  assert.ok(simulado.agendadas.some((n: any) => n.identifier.startsWith('agua-')), 'amanhã continua');

  await cfg.salvarConfiguracoes({ lembreteAguaAtivo: false });
  await lembretes.reagendarLembretesAgua();
  assert.equal(simulado.agendadas.filter((n: any) => n.identifier.startsWith('agua-')).length, 0);
});

test('botão "+ copo" da notificação registra uma vez só', async () => {
  const antes = (await h.totaisAguaPorDia([datas.diaLocal()]))[datas.diaLocal()] ?? 0;
  const resposta = {
    actionIdentifier: 'copo',
    notification: { date: 123, request: { identifier: 'agua-1', content: { data: { tipo: 'agua' } } } },
  };
  await tratarRespostaNotificacao(resposta, 'fundo');
  await tratarRespostaNotificacao(resposta, 'app'); // a mesma resposta pelos dois caminhos
  const depois = (await h.totaisAguaPorDia([datas.diaLocal()]))[datas.diaLocal()];
  assert.equal(depois - antes, (await cfg.lerConfiguracoes()).copoMl);
  assert.ok(simulado.dispensadas.includes('agua-1'), 'a notificação some da central');

  simulado.navegacoes = [];
  await tratarRespostaNotificacao(
    { actionIdentifier: 'expo.modules.notifications.actions.DEFAULT', notification: { date: 456, request: { identifier: 'agua-2', content: { data: { tipo: 'agua' } } } } },
    'app',
  );
  assert.equal(simulado.navegacoes.length, 1, 'tocar na notificação abre a hidratação');
});

test('dados do widget de água', async () => {
  await cfg.salvarConfiguracoes({ metaAguaMl: 2500, copoMl: 300, garrafaMl: 750 });
  const w = await dados.lerDadosWidgetAgua();
  assert.equal(w.metaMl, 2500);
  assert.equal(w.copoMl, 300);
  assert.equal(w.garrafaMl, 750);
  assert.ok(w.totalMl >= 2000);
});

test('dados do widget de treino: vazio, próximo e em andamento', async () => {
  assert.equal((await dados.lerDadosWidgetTreino()).estado, 'vazio');
  const id = await t.criarTreino('Treino A');
  assert.equal((await dados.lerDadosWidgetTreino()).estado, 'vazio', 'ficha sem exercícios');
  await t.salvarExercicioNaFicha(id, {
    nome: 'Supino', seriesAlvo: 3, repsAlvo: '10', cargaAlvoKg: null, descansoSeriesS: 60, descansoAposS: 60,
  });
  const proximo = await dados.lerDadosWidgetTreino();
  assert.equal(proximo.estado, 'proximo');
  assert.equal(proximo.nome, 'Treino A');
  assert.equal(proximo.treinoId, id);
  assert.match(proximo.detalhe, /1 exercício · ~\d+ min/);
  assert.match(proximo.semana, /^0 de 4 na semana/);

  await s.iniciarOuRetomarSessao(id);
  const andamento = await dados.lerDadosWidgetTreino();
  assert.equal(andamento.estado, 'andamento');
  assert.equal(andamento.treinoId, id);
});

test('anel do widget em SVG', () => {
  assert.ok(!anelSvg(0, '#4DA8FF', '#1A222B', 96, 10).includes('stroke-dasharray'));
  const meio = anelSvg(0.5, '#4DA8FF', '#1A222B', 96, 10);
  const [preenchido, total] = meio.match(/stroke-dasharray="([\d.]+) ([\d.]+)"/)!.slice(1).map(Number);
  assert.ok(Math.abs(preenchido / total - 0.5) < 0.01);
  const cheio = anelSvg(3, '#4DA8FF', '#1A222B', 96, 10).match(/stroke-dasharray="([\d.]+) ([\d.]+)"/)!;
  assert.equal(cheio[1], cheio[2], 'passou da meta: anel completo, sem estourar');
});

// ---------- Widget de métricas ----------

test('último recorde: a série mais recente que superou a maior carga anterior', () => {
  const serie = (exercicioId: string, cargaKg: number | null, concluidaEm: number) =>
    ({ exercicioId, nome: exercicioId, cargaKg, repeticoes: 5, concluidaEm });
  assert.equal(historicoLogica.encontrarUltimoRecorde([serie('supino', 60, 1)]), null, 'primeira vez não conta');
  const r = historicoLogica.encontrarUltimoRecorde([
    serie('supino', 60, 1), serie('agacho', 100, 2), serie('supino', 65, 3),
    serie('agacho', 100, 4), serie('supino', 62.5, 5), serie('agacho', null, 6),
  ]);
  assert.deepEqual([r.nome, r.cargaKg, r.data], ['supino', 65, 3], 'empatar ou cair não é recorde');
});

test('texto do volume da semana', () => {
  assert.equal(dados.textoVolume(0, 0), 'Nenhuma série com carga nesta semana');
  assert.equal(dados.textoVolume(4520, 0), '4.520 kg na semana');
  assert.equal(dados.textoVolume(5400, 5000), '5.400 kg na semana · +8% vs. semana passada');
  assert.equal(dados.textoVolume(4500, 5000), '4.500 kg na semana · -10% vs. semana passada');
});

test('barras e anel em SVG', () => {
  const svg = barrasSvg([0, 1000, 2500, 3000], 2500, 200, 44);
  assert.equal((svg.match(/<rect /g) || []).length, 4);
  assert.equal((svg.match(/fill="#4DA8FF"/g) || []).length, 2, 'dias na meta em azul cheio');
  assert.ok(svg.includes('fill="#2D5C88"'), 'abaixo da meta em azul escuro');
  assert.ok(anelSvg(0.5, '#4DA8FF', '#26303B', 96, 9, true).includes('fill-opacity="0.55"'), 'disco escuro atrás do anel');
});

test('dias da semana: segunda a domingo', () => {
  const dias = datas.diasDaSemana(new Date(2026, 9, 4)); // domingo
  assert.deepEqual(dias.map((d: any) => d.inicial), ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']);
  assert.equal(dias[0].dia, '2026-09-28');
  assert.equal(dias[6].dia, '2026-10-04');
});

test('dados do widget de métricas', async () => {
  const [treino] = await t.listarTreinos();
  const [ex] = await t.listarExerciciosDaFicha(treino.id);
  const inicioSemana = datas.inicioDaSemana().getTime();
  const semana = 7 * 86_400_000;

  // semana passada (no mesmo ponto da semana) e esta semana, com recorde nesta
  const sessao = async (quando: number, cargas: number[]) => {
    const id = novoId();
    await db.insert(sessoes).values({ id, treinoId: treino.id, status: 'concluida', iniciadaEm: quando, finalizadaEm: quando + 1000 });
    for (const [i, cargaKg] of cargas.entries()) {
      await db.insert(seriesRealizadas).values({
        id: novoId(), sessaoId: id, exercicioId: ex.exercicioId, treinoExercicioId: ex.id,
        numeroSerie: i + 1, cargaKg, repeticoes: 10, concluidaEm: quando + i,
      });
    }
  };
  await s.encerrarSessao((await s.buscarSessaoAberta()).id); // fecha a que o teste anterior deixou aberta
  await sessao(inicioSemana - semana + 1000, [50, 50]); // volume 1000
  await sessao(inicioSemana + 1000, [55, 55]); // volume 1100, recorde 55

  const m = await dados.lerDadosWidgetMetricas();
  assert.deepEqual(m.volume, { atual: 1100, anterior: 1000 });
  assert.equal(m.recorde.cargaKg, 55);
  assert.equal(m.semana.total, 1);
  assert.equal(m.semana.dias.length, 7);
  assert.equal(m.semana.dias.filter((d: any) => d.estado === 'feito').length, 1);
  // conta só os treinos a partir do dia 1º (no começo do mês, a semana pode começar no mês anterior)
  const agora = new Date();
  const inicioMes = new Date(agora.getFullYear(), agora.getMonth(), 1).getTime();
  const esperado = [inicioSemana - semana + 1000, inicioSemana + 1000].filter((q) => q >= inicioMes).length;
  assert.equal(m.treinosNoMes, esperado);
  assert.equal(m.agua.ultimos7.length, 7);
  assert.equal(m.agua.ultimos7[6].total, m.agua.hoje);
  assert.equal(m.agua.meta, 2500);
});
