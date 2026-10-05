import { and, desc, eq, inArray, isNull, sql } from 'drizzle-orm';

import { db } from '../../db/client';
import { hidratacaoRegistros } from '../../db/schema';
import { diaLocal } from '../../lib/datas';
import { novoId } from '../../lib/ids';

export async function registrarAgua(quantidadeMl: number) {
  const agora = Date.now();
  await db
    .insert(hidratacaoRegistros)
    .values({ id: novoId(), quantidadeMl, registradoEm: agora, dia: diaLocal(agora) });
}

export async function desfazerRegistroAgua(id: string) {
  await db
    .update(hidratacaoRegistros)
    .set({ excluidoEm: Date.now() })
    .where(eq(hidratacaoRegistros.id, id));
}

export function listarRegistrosAgua(dia: string) {
  return db
    .select({
      id: hidratacaoRegistros.id,
      quantidadeMl: hidratacaoRegistros.quantidadeMl,
      registradoEm: hidratacaoRegistros.registradoEm,
    })
    .from(hidratacaoRegistros)
    .where(and(eq(hidratacaoRegistros.dia, dia), isNull(hidratacaoRegistros.excluidoEm)))
    .orderBy(desc(hidratacaoRegistros.registradoEm));
}

/** { 'AAAA-MM-DD': total em ml } para os dias pedidos (dias sem registro ficam de fora). */
export async function totaisAguaPorDia(dias: string[]) {
  const linhas = await db
    .select({
      dia: hidratacaoRegistros.dia,
      total: sql<number>`coalesce(sum(${hidratacaoRegistros.quantidadeMl}), 0)`.mapWith(Number),
    })
    .from(hidratacaoRegistros)
    .where(and(inArray(hidratacaoRegistros.dia, dias), isNull(hidratacaoRegistros.excluidoEm)))
    .groupBy(hidratacaoRegistros.dia);

  const totais: Record<string, number> = {};
  for (const { dia, total } of linhas) totais[dia] = total;
  return totais;
}
