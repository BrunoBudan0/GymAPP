import { and, count, desc, eq, gte, isNull, lt, max } from 'drizzle-orm';

import { db } from '../../db/client';
import { seriesRealizadas, sessoes, treinos } from '../../db/schema';
import { deslocarDias, diaLocal, inicioDaSemana } from '../../lib/datas';
import { novoId } from '../../lib/ids';
import { listarExerciciosDaFicha, listarTreinos, type ExercicioDaFicha, type TreinoResumo } from './repo';

/** Uma sessão pausada pode ser retomada por até 12 h; depois disso é fechada. */
export const LIMITE_RETOMADA_MS = 12 * 3600 * 1000;

export type SessaoAberta = {
  id: string;
  treinoId: string | null;
  nomeTreino: string | null;
  iniciadaEm: number;
};

/** Treino pausado ou interrompido que ainda pode ser continuado. */
export async function buscarSessaoAberta(): Promise<SessaoAberta | null> {
  const [aberta] = await db
    .select({
      id: sessoes.id,
      treinoId: sessoes.treinoId,
      nomeTreino: treinos.nome,
      iniciadaEm: sessoes.iniciadaEm,
    })
    .from(sessoes)
    .leftJoin(treinos, eq(treinos.id, sessoes.treinoId))
    .where(
      and(
        eq(sessoes.status, 'em_andamento'),
        gte(sessoes.iniciadaEm, Date.now() - LIMITE_RETOMADA_MS),
        isNull(sessoes.excluidoEm),
      ),
    )
    .orderBy(desc(sessoes.iniciadaEm))
    .limit(1);
  return aberta ?? null;
}

/** Abre uma sessão nova, ou retoma a que está aberta para o mesmo treino. */
export async function iniciarOuRetomarSessao(treinoId: string) {
  const aberta = await buscarSessaoAberta();
  if (aberta?.treinoId === treinoId) {
    await fecharSessoesAbandonadas({ manterId: aberta.id });
    return { id: aberta.id, iniciadaEm: aberta.iniciadaEm, retomada: true };
  }

  await fecharSessoesAbandonadas();
  const id = novoId();
  const iniciadaEm = Date.now();
  await db.insert(sessoes).values({ id, treinoId, status: 'em_andamento', iniciadaEm });
  return { id, iniciadaEm, retomada: false };
}

/**
 * Encerra a sessão: com séries registradas ela conta como concluída; sem nenhuma, cancelada.
 * `finalizadaEm` permite usar a hora da última série em sessões abandonadas.
 */
export async function encerrarSessao(id: string, finalizadaEm = Date.now()) {
  const [{ total }] = await db
    .select({ total: count(seriesRealizadas.id) })
    .from(seriesRealizadas)
    .where(and(eq(seriesRealizadas.sessaoId, id), isNull(seriesRealizadas.excluidoEm)));
  const status = total > 0 ? ('concluida' as const) : ('cancelada' as const);
  await db.update(sessoes).set({ status, finalizadaEm }).where(eq(sessoes.id, id));
  return status;
}

/**
 * Fecha sessões que ficaram abertas (app fechado no meio, treino pausado e esquecido).
 * apenasAntigas: só as que passaram do limite de retomada (usado ao abrir o app).
 */
export async function fecharSessoesAbandonadas(opcoes: { manterId?: string; apenasAntigas?: boolean } = {}) {
  const abertas = await db
    .select({ id: sessoes.id, iniciadaEm: sessoes.iniciadaEm })
    .from(sessoes)
    .where(
      and(
        eq(sessoes.status, 'em_andamento'),
        opcoes.apenasAntigas ? lt(sessoes.iniciadaEm, Date.now() - LIMITE_RETOMADA_MS) : undefined,
      ),
    );

  for (const sessao of abertas) {
    if (sessao.id === opcoes.manterId) continue;
    const [{ ultima }] = await db
      .select({ ultima: max(seriesRealizadas.concluidaEm) })
      .from(seriesRealizadas)
      .where(and(eq(seriesRealizadas.sessaoId, sessao.id), isNull(seriesRealizadas.excluidoEm)));
    await encerrarSessao(sessao.id, ultima ?? sessao.iniciadaEm);
  }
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
