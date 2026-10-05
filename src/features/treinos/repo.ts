import { and, asc, count, eq, isNull, max } from 'drizzle-orm';

import { db } from '../../db/client';
import { exercicios, treinoExercicios, treinos } from '../../db/schema';
import { novoId } from '../../lib/ids';
import { normalizar } from '../../lib/texto';

export type TreinoResumo = {
  id: string;
  nome: string;
  ordem: number;
  totalExercicios: number;
};

export type ExercicioDaFicha = {
  id: string;
  exercicioId: string;
  nome: string;
  ordem: number;
  seriesAlvo: number;
  repsAlvo: string;
  cargaAlvoKg: number | null;
  descansoSeriesS: number;
  descansoAposS: number;
};

export type DadosExercicio = Omit<ExercicioDaFicha, 'id' | 'exercicioId' | 'ordem'>;

// ---------- Treinos (fichas) ----------

export function listarTreinos(): Promise<TreinoResumo[]> {
  return db
    .select({
      id: treinos.id,
      nome: treinos.nome,
      ordem: treinos.ordem,
      totalExercicios: count(treinoExercicios.id),
    })
    .from(treinos)
    .leftJoin(
      treinoExercicios,
      and(eq(treinoExercicios.treinoId, treinos.id), isNull(treinoExercicios.excluidoEm)),
    )
    .where(and(isNull(treinos.excluidoEm), eq(treinos.arquivado, false)))
    .groupBy(treinos.id)
    .orderBy(asc(treinos.ordem));
}

export async function buscarTreino(id: string) {
  const [treino] = await db.select().from(treinos).where(eq(treinos.id, id)).limit(1);
  return treino ?? null;
}

export async function criarTreino(nome: string) {
  const [{ maior }] = await db
    .select({ maior: max(treinos.ordem) })
    .from(treinos)
    .where(isNull(treinos.excluidoEm));
  const id = novoId();
  await db.insert(treinos).values({ id, nome: nome.trim(), ordem: (maior ?? -1) + 1 });
  return id;
}

export async function renomearTreino(id: string, nome: string) {
  await db.update(treinos).set({ nome: nome.trim() }).where(eq(treinos.id, id));
}

export async function excluirTreino(id: string) {
  await db.update(treinos).set({ excluidoEm: Date.now() }).where(eq(treinos.id, id));
}

export async function moverTreino(id: string, direcao: -1 | 1) {
  const lista = await listarTreinos();
  const novaOrdem = trocarPosicao(lista.map((t) => t.id), id, direcao);
  if (!novaOrdem) return;
  db.transaction((tx) => {
    novaOrdem.forEach((treinoId, ordem) => {
      tx.update(treinos).set({ ordem }).where(eq(treinos.id, treinoId)).run();
    });
  });
}

// ---------- Exercícios da ficha ----------

export function listarExerciciosDaFicha(treinoId: string): Promise<ExercicioDaFicha[]> {
  return db
    .select({
      id: treinoExercicios.id,
      exercicioId: treinoExercicios.exercicioId,
      nome: exercicios.nome,
      ordem: treinoExercicios.ordem,
      seriesAlvo: treinoExercicios.seriesAlvo,
      repsAlvo: treinoExercicios.repsAlvo,
      cargaAlvoKg: treinoExercicios.cargaAlvoKg,
      descansoSeriesS: treinoExercicios.descansoSeriesS,
      descansoAposS: treinoExercicios.descansoAposS,
    })
    .from(treinoExercicios)
    .innerJoin(exercicios, eq(exercicios.id, treinoExercicios.exercicioId))
    .where(and(eq(treinoExercicios.treinoId, treinoId), isNull(treinoExercicios.excluidoEm)))
    .orderBy(asc(treinoExercicios.ordem));
}

export async function salvarExercicioNaFicha(treinoId: string, dados: DadosExercicio, id?: string) {
  const exercicioId = await obterOuCriarExercicio(dados.nome);
  const campos = {
    exercicioId,
    seriesAlvo: dados.seriesAlvo,
    repsAlvo: dados.repsAlvo.trim(),
    cargaAlvoKg: dados.cargaAlvoKg,
    descansoSeriesS: dados.descansoSeriesS,
    descansoAposS: dados.descansoAposS,
  };

  if (id) {
    await db.update(treinoExercicios).set(campos).where(eq(treinoExercicios.id, id));
    return;
  }

  const [{ maior }] = await db
    .select({ maior: max(treinoExercicios.ordem) })
    .from(treinoExercicios)
    .where(and(eq(treinoExercicios.treinoId, treinoId), isNull(treinoExercicios.excluidoEm)));
  await db
    .insert(treinoExercicios)
    .values({ id: novoId(), treinoId, ordem: (maior ?? -1) + 1, ...campos });
}

export async function removerExercicioDaFicha(id: string) {
  await db
    .update(treinoExercicios)
    .set({ excluidoEm: Date.now() })
    .where(eq(treinoExercicios.id, id));
}

export async function moverExercicioNaFicha(treinoId: string, id: string, direcao: -1 | 1) {
  const lista = await listarExerciciosDaFicha(treinoId);
  const novaOrdem = trocarPosicao(lista.map((e) => e.id), id, direcao);
  if (!novaOrdem) return;
  db.transaction((tx) => {
    novaOrdem.forEach((itemId, ordem) => {
      tx.update(treinoExercicios).set({ ordem }).where(eq(treinoExercicios.id, itemId)).run();
    });
  });
}

// ---------- Catálogo ----------

export function listarCatalogo() {
  return db
    .select({ id: exercicios.id, nome: exercicios.nome, chave: exercicios.nomeNormalizado })
    .from(exercicios)
    .where(isNull(exercicios.excluidoEm))
    .orderBy(asc(exercicios.nomeNormalizado));
}

/** Corrige o nome no catálogo: vale para todos os treinos e mantém o histórico. */
export async function renomearExercicio(exercicioId: string, nome: string) {
  await db
    .update(exercicios)
    .set({ nome: nome.trim().replace(/\s+/g, ' '), nomeNormalizado: normalizar(nome) })
    .where(eq(exercicios.id, exercicioId));
}

async function obterOuCriarExercicio(nome: string) {
  const chave = normalizar(nome);
  const [existente] = await db
    .select({ id: exercicios.id })
    .from(exercicios)
    .where(and(eq(exercicios.nomeNormalizado, chave), isNull(exercicios.excluidoEm)))
    .limit(1);
  if (existente) return existente.id;

  const id = novoId();
  await db
    .insert(exercicios)
    .values({ id, nome: nome.trim().replace(/\s+/g, ' '), nomeNormalizado: chave });
  return id;
}

/** Troca o item de lugar com o vizinho; retorna null se não houver para onde mover. */
function trocarPosicao(ids: string[], id: string, direcao: -1 | 1) {
  const i = ids.indexOf(id);
  const j = i + direcao;
  if (i < 0 || j < 0 || j >= ids.length) return null;
  const copia = [...ids];
  [copia[i], copia[j]] = [copia[j], copia[i]];
  return copia;
}
