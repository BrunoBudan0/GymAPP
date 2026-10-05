import { and, asc, count, countDistinct, desc, eq, isNull, max, sql } from 'drizzle-orm';

import { db } from '../../db/client';
import { exercicios, seriesRealizadas, sessoes, treinos } from '../../db/schema';
import { agruparEvolucao } from './logica';

const serieValida = and(
  eq(seriesRealizadas.sessaoId, sessoes.id),
  isNull(seriesRealizadas.excluidoEm),
);

export type SessaoResumo = {
  id: string;
  nomeTreino: string | null;
  iniciadaEm: number;
  finalizadaEm: number | null;
  totalSeries: number;
  volume: number;
};

/** Treinos concluídos, do mais recente para o mais antigo. */
export function listarSessoesConcluidas(limite = 300): Promise<SessaoResumo[]> {
  return db
    .select({
      id: sessoes.id,
      nomeTreino: treinos.nome,
      iniciadaEm: sessoes.iniciadaEm,
      finalizadaEm: sessoes.finalizadaEm,
      totalSeries: count(seriesRealizadas.id),
      volume: sql<number>`coalesce(sum(${seriesRealizadas.cargaKg} * ${seriesRealizadas.repeticoes}), 0)`.mapWith(Number),
    })
    .from(sessoes)
    .leftJoin(treinos, eq(treinos.id, sessoes.treinoId))
    .leftJoin(seriesRealizadas, serieValida)
    .where(and(eq(sessoes.status, 'concluida'), isNull(sessoes.excluidoEm)))
    .groupBy(sessoes.id)
    .orderBy(desc(sessoes.iniciadaEm))
    .limit(limite);
}

export type SerieDoDetalhe = {
  id: string;
  sessaoId: string;
  exercicioId: string;
  treinoExercicioId: string | null;
  nomeExercicio: string;
  numeroSerie: number;
  cargaKg: number | null;
  repeticoes: number;
  concluidaEm: number;
};

export async function buscarDetalheSessao(sessaoId: string) {
  const [sessao] = await db
    .select({
      id: sessoes.id,
      nomeTreino: treinos.nome,
      iniciadaEm: sessoes.iniciadaEm,
      finalizadaEm: sessoes.finalizadaEm,
    })
    .from(sessoes)
    .leftJoin(treinos, eq(treinos.id, sessoes.treinoId))
    .where(eq(sessoes.id, sessaoId))
    .limit(1);
  if (!sessao) return null;

  const series: SerieDoDetalhe[] = await db
    .select({
      id: seriesRealizadas.id,
      sessaoId: seriesRealizadas.sessaoId,
      exercicioId: seriesRealizadas.exercicioId,
      treinoExercicioId: seriesRealizadas.treinoExercicioId,
      nomeExercicio: exercicios.nome,
      numeroSerie: seriesRealizadas.numeroSerie,
      cargaKg: seriesRealizadas.cargaKg,
      repeticoes: seriesRealizadas.repeticoes,
      concluidaEm: seriesRealizadas.concluidaEm,
    })
    .from(seriesRealizadas)
    .innerJoin(exercicios, eq(exercicios.id, seriesRealizadas.exercicioId))
    .where(and(eq(seriesRealizadas.sessaoId, sessaoId), isNull(seriesRealizadas.excluidoEm)))
    .orderBy(asc(seriesRealizadas.concluidaEm));

  // Agrupa por exercício na ordem em que foram feitos
  const grupos: { exercicioId: string; nome: string; series: SerieDoDetalhe[] }[] = [];
  for (const s of series) {
    let grupo = grupos.find((g) => g.exercicioId === s.exercicioId);
    if (!grupo) {
      grupo = { exercicioId: s.exercicioId, nome: s.nomeExercicio, series: [] };
      grupos.push(grupo);
    }
    grupo.series.push(s);
  }
  return { ...sessao, series, grupos };
}

/** Some do histórico, dos gráficos, da semana e do rodízio. */
export async function excluirSessao(sessaoId: string) {
  await db.update(sessoes).set({ excluidoEm: Date.now() }).where(eq(sessoes.id, sessaoId));
}

export type ExercicioComHistorico = {
  id: string;
  nome: string;
  totalSessoes: number;
  ultimaVez: number;
  cargaMax: number | null;
};

export function listarExerciciosComHistorico(): Promise<ExercicioComHistorico[]> {
  return db
    .select({
      id: exercicios.id,
      nome: exercicios.nome,
      totalSessoes: countDistinct(seriesRealizadas.sessaoId),
      ultimaVez: sql<number>`max(${seriesRealizadas.concluidaEm})`.mapWith(Number),
      cargaMax: max(seriesRealizadas.cargaKg),
    })
    .from(seriesRealizadas)
    .innerJoin(exercicios, eq(exercicios.id, seriesRealizadas.exercicioId))
    .innerJoin(sessoes, eq(sessoes.id, seriesRealizadas.sessaoId))
    .where(and(isNull(seriesRealizadas.excluidoEm), isNull(sessoes.excluidoEm)))
    .groupBy(exercicios.id)
    .orderBy(desc(sql`max(${seriesRealizadas.concluidaEm})`));
}

export async function buscarEvolucaoExercicio(exercicioId: string) {
  const [exercicio] = await db
    .select({ id: exercicios.id, nome: exercicios.nome })
    .from(exercicios)
    .where(eq(exercicios.id, exercicioId))
    .limit(1);
  const series = await db
    .select({
      sessaoId: seriesRealizadas.sessaoId,
      cargaKg: seriesRealizadas.cargaKg,
      repeticoes: seriesRealizadas.repeticoes,
      concluidaEm: seriesRealizadas.concluidaEm,
    })
    .from(seriesRealizadas)
    .innerJoin(sessoes, eq(sessoes.id, seriesRealizadas.sessaoId))
    .where(
      and(
        eq(seriesRealizadas.exercicioId, exercicioId),
        isNull(seriesRealizadas.excluidoEm),
        isNull(sessoes.excluidoEm),
      ),
    );
  return { exercicio: exercicio ?? null, ...agruparEvolucao(series) };
}

/** Maior carga já registrada no exercício (fora da sessão atual). Base para avisar recorde. */
export async function buscarRecordeCarga(exercicioId: string, excetoSessaoId?: string) {
  const [{ recorde }] = await db
    .select({ recorde: max(seriesRealizadas.cargaKg) })
    .from(seriesRealizadas)
    .innerJoin(sessoes, eq(sessoes.id, seriesRealizadas.sessaoId))
    .where(
      and(
        eq(seriesRealizadas.exercicioId, exercicioId),
        isNull(seriesRealizadas.excluidoEm),
        isNull(sessoes.excluidoEm),
        excetoSessaoId ? sql`${seriesRealizadas.sessaoId} <> ${excetoSessaoId}` : undefined,
      ),
    );
  return recorde ?? null;
}
