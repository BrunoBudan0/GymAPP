// Dados que os widgets mostram. Sem dependência nativa: dá para testar no Node.
import { deslocarDias, diaLocal, diasDaSemana, inicioDaSemana, INICIAIS_SEMANA } from '../../lib/datas';
import { formatarInteiro } from '../../lib/texto';
import { lerConfiguracoes } from '../../features/configuracoes/repo';
import { totaisAguaPorDia } from '../../features/hidratacao/repo';
import { buscarUltimoRecorde, buscarVolumeEntre, contarTreinosDesde } from '../../features/historico/repo';
import type { RecordeRecente } from '../../features/historico/logica';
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

export type EstadoDia = 'feito' | 'hoje' | 'perdido' | 'futuro';

export type DadosWidgetMetricas = {
  semana: { total: number; meta: number; sequencia: number; dias: { inicial: string; estado: EstadoDia }[] };
  treinosNoMes: number;
  /** Volume desta semana até agora e no mesmo ponto da semana passada (comparação justa no meio da semana) */
  volume: { atual: number; anterior: number };
  recorde: RecordeRecente | null;
  agua: {
    hoje: number;
    meta: number;
    ultimos7: { inicial: string; total: number }[];
    media: number; // dos 6 dias já fechados
    diasNaMeta: number;
  };
};

export async function lerDadosWidgetMetricas(agora = new Date()): Promise<DadosWidgetMetricas> {
  const config = await lerConfiguracoes();
  const hoje = diaLocal(agora);
  const inicioSemana = inicioDaSemana(agora).getTime();
  const decorrido = agora.getTime() - inicioSemana;
  const umaSemana = 7 * 86_400_000;
  const inicioMes = new Date(agora.getFullYear(), agora.getMonth(), 1).getTime();
  const ultimos7 = Array.from({ length: 7 }, (_, i) => deslocarDias(agora, i - 6));

  const [resumo, treinosNoMes, atual, anterior, recorde, totais] = await Promise.all([
    buscarResumoSemana(config.metaTreinosSemana),
    contarTreinosDesde(inicioMes),
    buscarVolumeEntre(inicioSemana, agora.getTime() + 1),
    buscarVolumeEntre(inicioSemana - umaSemana, inicioSemana - umaSemana + decorrido + 1),
    buscarUltimoRecorde(30),
    totaisAguaPorDia(ultimos7.map((d) => diaLocal(d))),
  ]);

  const dias = diasDaSemana(agora).map(({ dia, inicial }) => ({
    inicial,
    estado: (resumo.diasTreinados.includes(dia)
      ? 'feito'
      : dia === hoje
        ? 'hoje'
        : dia < hoje
          ? 'perdido'
          : 'futuro') as EstadoDia,
  }));

  const meta = Math.max(config.metaAguaMl, 1);
  const agua7 = ultimos7.map((d) => ({ inicial: INICIAIS_SEMANA[d.getDay()], total: totais[diaLocal(d)] ?? 0 }));
  const fechados = agua7.slice(0, -1).map((d) => d.total);

  return {
    semana: { total: resumo.total, meta: config.metaTreinosSemana, sequencia: resumo.sequenciaSemanas, dias },
    treinosNoMes,
    volume: { atual, anterior },
    recorde,
    agua: {
      hoje: totais[hoje] ?? 0,
      meta,
      ultimos7: agua7,
      media: fechados.reduce((a, b) => a + b, 0) / fechados.length,
      diasNaMeta: fechados.filter((t) => t >= meta).length,
    },
  };
}

/** "12.340 kg na semana · +8% vs. semana passada" (comparando até o mesmo dia da semana) */
export function textoVolume(atual: number, anterior: number) {
  if (atual === 0 && anterior === 0) return 'Nenhuma série com carga nesta semana';
  const base = `${formatarInteiro(atual)} kg na semana`;
  if (anterior === 0) return base;
  const variacao = Math.round(((atual - anterior) / anterior) * 100);
  return `${base} · ${variacao >= 0 ? '+' : ''}${variacao}% vs. semana passada`;
}
