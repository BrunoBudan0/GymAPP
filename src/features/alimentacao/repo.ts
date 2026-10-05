import { and, asc, eq, isNull } from 'drizzle-orm';

import { db } from '../../db/client';
import { refeicoes } from '../../db/schema';
import { diaLocal } from '../../lib/datas';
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

/** Editar mantém o horário original da refeição. */
export async function salvarRefeicao(dados: DadosRefeicao, id?: string) {
  const campos = { nome: dados.nome.trim(), itens: dados.itens.trim() };
  if (id) {
    await db.update(refeicoes).set(campos).where(eq(refeicoes.id, id));
    return;
  }
  const agora = Date.now();
  await db
    .insert(refeicoes)
    .values({ id: novoId(), ...campos, registradoEm: agora, dia: diaLocal(agora) });
}

export async function excluirRefeicao(id: string) {
  await db.update(refeicoes).set({ excluidoEm: Date.now() }).where(eq(refeicoes.id, id));
}
