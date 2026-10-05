import { and, asc, desc, eq, isNull, ne } from 'drizzle-orm';

import { db } from '../../db/client';
import { seriesRealizadas, sessoes } from '../../db/schema';
import { novoId } from '../../lib/ids';

export type SerieRealizada = {
  id: string;
  sessaoId: string;
  exercicioId: string;
  treinoExercicioId: string | null;
  numeroSerie: number;
  cargaKg: number | null;
  repeticoes: number;
  concluidaEm: number;
};

export type CargaReps = { cargaKg: number | null; repeticoes: number };

export function listarSeriesDaSessao(sessaoId: string): Promise<SerieRealizada[]> {
  return db
    .select({
      id: seriesRealizadas.id,
      sessaoId: seriesRealizadas.sessaoId,
      exercicioId: seriesRealizadas.exercicioId,
      treinoExercicioId: seriesRealizadas.treinoExercicioId,
      numeroSerie: seriesRealizadas.numeroSerie,
      cargaKg: seriesRealizadas.cargaKg,
      repeticoes: seriesRealizadas.repeticoes,
      concluidaEm: seriesRealizadas.concluidaEm,
    })
    .from(seriesRealizadas)
    .where(and(eq(seriesRealizadas.sessaoId, sessaoId), isNull(seriesRealizadas.excluidoEm)))
    .orderBy(asc(seriesRealizadas.concluidaEm));
}

export async function registrarSerie(dados: Omit<SerieRealizada, 'id' | 'concluidaEm'>) {
  const id = novoId();
  await db.insert(seriesRealizadas).values({ id, ...dados, concluidaEm: Date.now() });
  return id;
}

export async function atualizarSerie(id: string, campos: CargaReps) {
  await db.update(seriesRealizadas).set(campos).where(eq(seriesRealizadas.id, id));
}

export async function excluirSerie(id: string) {
  await db
    .update(seriesRealizadas)
    .set({ excluidoEm: Date.now() })
    .where(eq(seriesRealizadas.id, id));
}

export type UltimaExecucao = { sessaoId: string; data: number; series: CargaReps[] };

/** Séries da sessão mais recente em que o exercício foi feito (ignorando a sessão atual). */
export async function buscarUltimaExecucao(
  exercicioId: string,
  excetoSessaoId?: string,
): Promise<UltimaExecucao | null> {
  const [ultima] = await db
    .select({ sessaoId: seriesRealizadas.sessaoId, data: seriesRealizadas.concluidaEm })
    .from(seriesRealizadas)
    .innerJoin(sessoes, eq(sessoes.id, seriesRealizadas.sessaoId))
    .where(
      and(
        eq(seriesRealizadas.exercicioId, exercicioId),
        isNull(seriesRealizadas.excluidoEm),
        isNull(sessoes.excluidoEm),
        excetoSessaoId ? ne(seriesRealizadas.sessaoId, excetoSessaoId) : undefined,
      ),
    )
    .orderBy(desc(seriesRealizadas.concluidaEm))
    .limit(1);
  if (!ultima) return null;

  const series = await db
    .select({ cargaKg: seriesRealizadas.cargaKg, repeticoes: seriesRealizadas.repeticoes })
    .from(seriesRealizadas)
    .where(
      and(
        eq(seriesRealizadas.sessaoId, ultima.sessaoId),
        eq(seriesRealizadas.exercicioId, exercicioId),
        isNull(seriesRealizadas.excluidoEm),
      ),
    )
    .orderBy(asc(seriesRealizadas.concluidaEm));
  return { ...ultima, series };
}
