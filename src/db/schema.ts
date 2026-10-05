import { index, integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

// Datas em milissegundos (Date.now()). Exclusão é lógica: preenche excluido_em,
// assim o histórico não quebra e a sincronização futura fica simples.
// Os IDs (UUID) são gerados nos repositórios com novoId().
const datas = {
  criadoEm: integer('criado_em')
    .notNull()
    .$defaultFn(() => Date.now()),
  atualizadoEm: integer('atualizado_em')
    .notNull()
    .$defaultFn(() => Date.now())
    .$onUpdateFn(() => Date.now()),
  excluidoEm: integer('excluido_em'),
};

export const configuracoes = sqliteTable('configuracoes', {
  chave: text('chave').primaryKey(),
  valor: text('valor').notNull(), // JSON
});

// Catálogo: o "Supino reto" é um só, mesmo aparecendo em vários treinos
export const exercicios = sqliteTable(
  'exercicios',
  {
    id: text('id').primaryKey(),
    nome: text('nome').notNull(),
    nomeNormalizado: text('nome_normalizado').notNull(),
    grupoMuscular: text('grupo_muscular'),
    equipamento: text('equipamento'),
    observacoes: text('observacoes'),
    ...datas,
  },
  (t) => [index('exercicios_nome_idx').on(t.nomeNormalizado)],
);

// Fichas de treino (Treino A, B, C...)
export const treinos = sqliteTable('treinos', {
  id: text('id').primaryKey(),
  nome: text('nome').notNull(),
  descricao: text('descricao'),
  ordem: integer('ordem').notNull(),
  arquivado: integer('arquivado', { mode: 'boolean' }).notNull().default(false),
  ...datas,
});

// O que está planejado em cada ficha
export const treinoExercicios = sqliteTable(
  'treino_exercicios',
  {
    id: text('id').primaryKey(),
    treinoId: text('treino_id')
      .notNull()
      .references(() => treinos.id),
    exercicioId: text('exercicio_id')
      .notNull()
      .references(() => exercicios.id),
    ordem: integer('ordem').notNull(),
    seriesAlvo: integer('series_alvo').notNull(),
    repsAlvo: text('reps_alvo').notNull(), // "12" ou "8-12"
    cargaAlvoKg: real('carga_alvo_kg'),
    descansoSeriesS: integer('descanso_series_s').notNull(),
    descansoAposS: integer('descanso_apos_s').notNull(),
    ...datas,
  },
  (t) => [index('treino_exercicios_treino_idx').on(t.treinoId)],
);

// Cada vez que um treino é feito
export const sessoes = sqliteTable(
  'sessoes',
  {
    id: text('id').primaryKey(),
    treinoId: text('treino_id').references(() => treinos.id), // nulo = treino livre
    status: text('status', { enum: ['em_andamento', 'concluida', 'cancelada'] }).notNull(),
    iniciadaEm: integer('iniciada_em').notNull(),
    finalizadaEm: integer('finalizada_em'),
    notas: text('notas'),
    ...datas,
  },
  (t) => [index('sessoes_iniciada_idx').on(t.iniciadaEm)],
);

// O que foi feito de verdade em cada série (preenchido a partir do passo 4)
export const seriesRealizadas = sqliteTable(
  'series_realizadas',
  {
    id: text('id').primaryKey(),
    sessaoId: text('sessao_id')
      .notNull()
      .references(() => sessoes.id),
    exercicioId: text('exercicio_id')
      .notNull()
      .references(() => exercicios.id),
    treinoExercicioId: text('treino_exercicio_id').references(() => treinoExercicios.id),
    numeroSerie: integer('numero_serie').notNull(),
    tipo: text('tipo', { enum: ['aquecimento', 'normal'] })
      .notNull()
      .default('normal'),
    cargaKg: real('carga_kg'),
    repeticoes: integer('repeticoes').notNull(),
    rpe: real('rpe'),
    concluidaEm: integer('concluida_em').notNull(),
    ...datas,
  },
  (t) => [
    index('series_exercicio_data_idx').on(t.exercicioId, t.concluidaEm),
    index('series_sessao_idx').on(t.sessaoId),
  ],
);

export const hidratacaoRegistros = sqliteTable(
  'hidratacao_registros',
  {
    id: text('id').primaryKey(),
    quantidadeMl: integer('quantidade_ml').notNull(),
    registradoEm: integer('registrado_em').notNull(),
    dia: text('dia').notNull(), // data local 'AAAA-MM-DD'
    ...datas,
  },
  (t) => [index('hidratacao_dia_idx').on(t.dia)],
);

export const refeicoes = sqliteTable(
  'refeicoes',
  {
    id: text('id').primaryKey(),
    nome: text('nome').notNull(),
    itens: text('itens').notNull(),
    registradoEm: integer('registrado_em').notNull(),
    dia: text('dia').notNull(),
    ...datas,
  },
  (t) => [index('refeicoes_dia_idx').on(t.dia)],
);
