import { and, desc, eq, gte, isNull } from 'drizzle-orm';

import { db } from '../../db/client';
import { sessoes } from '../../db/schema';
import { deslocarDias, diaLocal, inicioDaSemana } from '../../lib/datas';
import { novoId } from '../../lib/ids';
import { listarExerciciosDaFicha, listarTreinos, type ExercicioDaFicha, type TreinoResumo } from './repo';

export async function iniciarSessao(treinoId: string) {
  // Sessões que ficaram abertas (app fechado no meio do treino) são canceladas
  await db
    .update(sessoes)
    .set({ status: 'cancelada' })
    .where(eq(sessoes.status, 'em_andamento'));

  const id = novoId();
  const iniciadaEm = Date.now();
  await db.insert(sessoes).values({ id, treinoId, status: 'em_andamento', iniciadaEm });
  return { id, iniciadaEm };
}

export async function finalizarSessao(id: string, status: 'concluida' | 'cancelada') {
  await db.update(sessoes).set({ status, finalizadaEm: Date.now() }).where(eq(sessoes.id, id));
}

// ---------- Próximo treino ----------

export type ProximoTreino = TreinoResumo & { duracaoEstimadaMin: number };

/** Rodízio: o treino seguinte ao último concluído, na ordem das fichas. */
export async function buscarProximoTreino(): Promise<ProximoTreino | null> {
  const lista = await listarTreinos();
  if (lista.length === 0) return null;

  const [ultima] = await db
    .select({ treinoId: sessoes.treinoId })
    .from(sessoes)
    .where(and(eq(sessoes.status, 'concluida'), isNull(sessoes.excluidoEm)))
    .orderBy(desc(sessoes.iniciadaEm))
    .limit(1);

  const indiceUltimo = ultima ? lista.findIndex((t) => t.id === ultima.treinoId) : -1;
  const proximo = lista[(indiceUltimo + 1) % lista.length];
  const exerciciosDaFicha = await listarExerciciosDaFicha(proximo.id);
  return { ...proximo, duracaoEstimadaMin: estimarDuracaoMin(exerciciosDaFicha) };
}

/** Estimativa grosseira: ~40 s por série + descansos planejados. */
export function estimarDuracaoMin(lista: ExercicioDaFicha[]) {
  const segundos = lista.reduce((total, ex, i) => {
    const series = ex.seriesAlvo * 40 + Math.max(0, ex.seriesAlvo - 1) * ex.descansoSeriesS;
    const aposExercicio = i < lista.length - 1 ? ex.descansoAposS : 0;
    return total + series + aposExercicio;
  }, 0);
  return Math.round(segundos / 60);
}

// ---------- Resumo da semana ----------

export type ResumoSemana = {
  diasTreinados: string[]; // datas locais da semana atual com treino concluído
  total: number;
  sequenciaSemanas: number;
};

/**
 * A sequência conta SEMANAS seguidas batendo a meta, não dias:
 * uma sequência diária puniria os dias de descanso.
 */
export async function buscarResumoSemana(metaPorSemana: number): Promise<ResumoSemana> {
  const semanaAtual = inicioDaSemana();
  const desde = deslocarDias(semanaAtual, -7 * 104).getTime();

  const linhas = await db
    .select({ iniciadaEm: sessoes.iniciadaEm })
    .from(sessoes)
    .where(
      and(
        eq(sessoes.status, 'concluida'),
        gte(sessoes.iniciadaEm, desde),
        isNull(sessoes.excluidoEm),
      ),
    );

  const diasPorSemana = new Map<number, Set<string>>();
  for (const { iniciadaEm } of linhas) {
    const chave = inicioDaSemana(iniciadaEm).getTime();
    if (!diasPorSemana.has(chave)) diasPorSemana.set(chave, new Set());
    diasPorSemana.get(chave)!.add(diaLocal(iniciadaEm));
  }
  const diasNaSemana = (inicio: Date) => diasPorSemana.get(inicio.getTime())?.size ?? 0;

  // A semana atual só entra na sequência depois de bater a meta
  let cursor = semanaAtual;
  if (diasNaSemana(cursor) < metaPorSemana) cursor = deslocarDias(cursor, -7);
  let sequenciaSemanas = 0;
  while (metaPorSemana > 0 && diasNaSemana(cursor) >= metaPorSemana) {
    sequenciaSemanas++;
    cursor = deslocarDias(cursor, -7);
  }

  const diasTreinados = [...(diasPorSemana.get(semanaAtual.getTime()) ?? [])];
  return { diasTreinados, total: diasTreinados.length, sequenciaSemanas };
}
