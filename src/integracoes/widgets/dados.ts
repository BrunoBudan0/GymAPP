// Dados que os widgets mostram. Sem dependência nativa: dá para testar no Node.
import { diaLocal } from '../../lib/datas';
import { lerConfiguracoes } from '../../features/configuracoes/repo';
import { totaisAguaPorDia } from '../../features/hidratacao/repo';
import {
  buscarProximoTreino,
  buscarResumoSemana,
  buscarSessaoAberta,
} from '../../features/treinos/sessoes';

export type DadosWidgetAgua = { totalMl: number; metaMl: number; copoMl: number; garrafaMl: number };

export async function lerDadosWidgetAgua(): Promise<DadosWidgetAgua> {
  const config = await lerConfiguracoes();
  const hoje = diaLocal();
  const totais = await totaisAguaPorDia([hoje]);
  return {
    totalMl: totais[hoje] ?? 0,
    metaMl: Math.max(config.metaAguaMl, 1),
    copoMl: config.copoMl,
    garrafaMl: config.garrafaMl,
  };
}

export type DadosWidgetTreino = {
  /** 'andamento': treino pausado; 'proximo': próximo do rodízio; 'vazio': sem treino pronto */
  estado: 'andamento' | 'proximo' | 'vazio';
  treinoId: string | null;
  nome: string;
  detalhe: string;
  semana: string;
};

export async function lerDadosWidgetTreino(): Promise<DadosWidgetTreino> {
  const config = await lerConfiguracoes();
  const [aberta, proximo, resumo] = await Promise.all([
    buscarSessaoAberta(),
    buscarProximoTreino(),
    buscarResumoSemana(config.metaTreinosSemana),
  ]);
  const semana =
    `${resumo.total} de ${config.metaTreinosSemana} na semana` +
    (resumo.sequenciaSemanas ? ` · ${resumo.sequenciaSemanas} sem. na meta` : '');

  if (aberta?.treinoId) {
    return { estado: 'andamento', treinoId: aberta.treinoId, nome: aberta.nomeTreino ?? 'Treino', detalhe: 'Pausado — toque para continuar', semana };
  }
  if (proximo && proximo.totalExercicios > 0) {
    const n = proximo.totalExercicios;
    return {
      estado: 'proximo',
      treinoId: proximo.id,
      nome: proximo.nome,
      detalhe: `${n} exercício${n === 1 ? '' : 's'} · ~${proximo.duracaoEstimadaMin} min`,
      semana,
    };
  }
  return { estado: 'vazio', treinoId: null, nome: 'Nenhum treino pronto', detalhe: 'Monte sua ficha no app', semana };
}
