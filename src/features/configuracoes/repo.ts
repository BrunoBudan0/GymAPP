import { db } from '../../db/client';
import { configuracoes } from '../../db/schema';
import { useConsulta } from '../../db/useConsulta';

export const PADROES = {
  nomeUsuario: '',
  metaAguaMl: 2500,
  copoMl: 250,
  garrafaMl: 500,
  metaTreinosSemana: 4,
  incrementoCargaKg: 2.5,
  lembreteAguaAtivo: false,
  lembreteAguaInicio: 8, // hora do primeiro lembrete
  lembreteAguaFim: 22, // nenhum lembrete depois desta hora
  lembreteAguaIntervaloH: 2,
};

export type Configuracoes = typeof PADROES;

export async function lerConfiguracoes(): Promise<Configuracoes> {
  const linhas = await db.select().from(configuracoes);
  const resultado: Record<string, unknown> = { ...PADROES };
  for (const { chave, valor } of linhas) {
    if (chave in PADROES) resultado[chave] = JSON.parse(valor);
  }
  return resultado as Configuracoes;
}

export async function salvarConfiguracoes(parcial: Partial<Configuracoes>) {
  for (const [chave, valor] of Object.entries(parcial)) {
    const json = JSON.stringify(valor);
    await db
      .insert(configuracoes)
      .values({ chave, valor: json })
      .onConflictDoUpdate({ target: configuracoes.chave, set: { valor: json } });
  }
}

export function useConfiguracoes() {
  return useConsulta(lerConfiguracoes, [configuracoes]) ?? PADROES;
}
