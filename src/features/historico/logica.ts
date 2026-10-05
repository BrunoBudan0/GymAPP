// Cálculos de evolução por exercício (puros, testáveis)
import type { CargaReps } from '../treinos/series';

/** 1RM estimado pela fórmula de Epley, arredondado para 0,5 kg. */
export function umRmEstimado(cargaKg: number, repeticoes: number) {
  if (repeticoes <= 0) return 0;
  const estimado = repeticoes === 1 ? cargaKg : cargaKg * (1 + repeticoes / 30);
  return Math.round(estimado * 2) / 2;
}

export type SerieComData = CargaReps & { sessaoId: string; concluidaEm: number };

export type SessaoDoExercicio = {
  sessaoId: string;
  data: number;
  series: CargaReps[];
  cargaMax: number | null;
  repsNaCargaMax: number | null;
  umRm: number | null;
  volume: number;
};

export type Recordes = {
  cargaMax: { cargaKg: number; repeticoes: number; data: number } | null;
  umRm: { valor: number; data: number } | null;
  volume: { valor: number; data: number } | null;
};

/** Agrupa as séries por treino (sessão) e calcula os recordes. Sessões em ordem cronológica. */
export function agruparEvolucao(series: SerieComData[]) {
  const porSessao = new Map<string, SerieComData[]>();
  for (const s of [...series].sort((a, b) => a.concluidaEm - b.concluidaEm)) {
    if (!porSessao.has(s.sessaoId)) porSessao.set(s.sessaoId, []);
    porSessao.get(s.sessaoId)!.push(s);
  }

  const sessoes: SessaoDoExercicio[] = [...porSessao.entries()].map(([sessaoId, lista]) => {
    let cargaMax: number | null = null;
    let repsNaCargaMax: number | null = null;
    let umRm: number | null = null;
    let volume = 0;
    for (const s of lista) {
      if (s.cargaKg == null) continue;
      volume += s.cargaKg * s.repeticoes;
      if (cargaMax === null || s.cargaKg > cargaMax || (s.cargaKg === cargaMax && s.repeticoes > repsNaCargaMax!)) {
        cargaMax = s.cargaKg;
        repsNaCargaMax = s.repeticoes;
      }
      const estimado = umRmEstimado(s.cargaKg, s.repeticoes);
      if (umRm === null || estimado > umRm) umRm = estimado;
    }
    return {
      sessaoId,
      data: lista[0].concluidaEm,
      series: lista.map(({ cargaKg, repeticoes }) => ({ cargaKg, repeticoes })),
      cargaMax,
      repsNaCargaMax,
      umRm,
      volume,
    };
  });

  const recordes: Recordes = { cargaMax: null, umRm: null, volume: null };
  for (const s of sessoes) {
    if (s.cargaMax !== null && (!recordes.cargaMax || s.cargaMax > recordes.cargaMax.cargaKg)) {
      recordes.cargaMax = { cargaKg: s.cargaMax, repeticoes: s.repsNaCargaMax!, data: s.data };
    }
    if (s.umRm !== null && (!recordes.umRm || s.umRm > recordes.umRm.valor)) {
      recordes.umRm = { valor: s.umRm, data: s.data };
    }
    if (s.volume > 0 && (!recordes.volume || s.volume > recordes.volume.valor)) {
      recordes.volume = { valor: s.volume, data: s.data };
    }
  }
  return { sessoes, recordes };
}

export type RecordeRecente = { nome: string; cargaKg: number; repeticoes: number; data: number };

/**
 * O recorde mais recente: a última série que superou a maior carga anterior do mesmo exercício.
 * A primeira vez num exercício não conta (não há com o que comparar).
 */
export function encontrarUltimoRecorde(
  series: { exercicioId: string; nome: string; cargaKg: number | null; repeticoes: number; concluidaEm: number }[],
): RecordeRecente | null {
  const maior = new Map<string, number>();
  let ultimo: RecordeRecente | null = null;
  for (const s of [...series].sort((a, b) => a.concluidaEm - b.concluidaEm)) {
    if (s.cargaKg == null) continue;
    const anterior = maior.get(s.exercicioId);
    if (anterior !== undefined && s.cargaKg > anterior) {
      ultimo = { nome: s.nome, cargaKg: s.cargaKg, repeticoes: s.repeticoes, data: s.concluidaEm };
    }
    if (anterior === undefined || s.cargaKg > anterior) maior.set(s.exercicioId, s.cargaKg);
  }
  return ultimo;
}

/** Agrupa itens por mês ("OUTUBRO 2026"), mantendo a ordem recebida. */
export function agruparPorMes<T>(itens: T[], data: (item: T) => number) {
  const MESES = [
    'JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO',
    'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO',
  ];
  const grupos: { titulo: string; itens: T[] }[] = [];
  for (const item of itens) {
    const d = new Date(data(item));
    const titulo = `${MESES[d.getMonth()]} ${d.getFullYear()}`;
    const ultimo = grupos[grupos.length - 1];
    if (ultimo?.titulo === titulo) ultimo.itens.push(item);
    else grupos.push({ titulo, itens: [item] });
  }
  return grupos;
}
