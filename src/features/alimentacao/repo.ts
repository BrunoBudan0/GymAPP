import { and, asc, eq, isNull } from 'drizzle-orm';

import { db } from '../../db/client';
import { refeicoes } from '../../db/schema';
import { dataDoDia, diaLocal } from '../../lib/datas';
import { novoId } from '../../lib/ids';

export type DadosRefeicao = { nome: string; itens: string };

export function listarRefeicoes(dia: string) {
  return db
    .select({
      id: refeicoes.id,
      nome: refeicoes.nome,
      itens: refeicoes.itens,
      registradoEm: refeicoes.registradoEm,
    })
    .from(refeicoes)
    .where(and(eq(refeicoes.dia, dia), isNull(refeicoes.excluidoEm)))
    .orderBy(asc(refeicoes.registradoEm));
}

/**
 * Editar mantém o horário original da refeição.
 * `dia` permite registrar num dia anterior (esqueceu de anotar ontem): usa a hora atual naquele dia.
 */
export async function salvarRefeicao(dados: DadosRefeicao, id?: string, dia?: string) {
  const campos = { nome: dados.nome.trim(), itens: dados.itens.trim() };
  if (id) {
    await db.update(refeicoes).set(campos).where(eq(refeicoes.id, id));
    return;
  }
  const quando = dia ? dataDoDia(dia).getTime() : Date.now();
  await db
    .insert(refeicoes)
    .values({ id: novoId(), ...campos, registradoEm: quando, dia: diaLocal(quando) });
}

export async function excluirRefeicao(id: string) {
  await db.update(refeicoes).set({ excluidoEm: Date.now() }).where(eq(refeicoes.id, id));
}
