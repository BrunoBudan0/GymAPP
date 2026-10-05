// Regras puras da execução do treino (sem banco, fáceis de testar)
import { formatarNumero } from '../../lib/texto';
import type { CargaReps } from './series';

/** "8-12" -> 8; "10" -> 10; "até a falha" -> null */
export function primeiroNumero(texto: string) {
  const achado = texto.match(/\d+/);
  return achado ? Number(achado[0]) : null;
}

/**
 * Valores pré-preenchidos para a próxima série, em ordem de prioridade:
 * 1. a série anterior deste treino (se você subiu a carga, ela continua);
 * 2. a mesma série da última vez que fez o exercício;
 * 3. o alvo da ficha.
 */
export function sugerirSerie(p: {
  numeroSerie: number;
  feitasAgora: CargaReps[];
  ultimaVez: CargaReps[] | null;
  cargaAlvoKg: number | null;
  repsAlvo: string;
}): CargaReps {
  const anterior = p.feitasAgora[p.feitasAgora.length - 1];
  if (anterior) return { cargaKg: anterior.cargaKg, repeticoes: anterior.repeticoes };

  if (p.ultimaVez?.length) {
    const mesma = p.ultimaVez[p.numeroSerie - 1] ?? p.ultimaVez[p.ultimaVez.length - 1];
    return { cargaKg: mesma.cargaKg, repeticoes: mesma.repeticoes };
  }
  return { cargaKg: p.cargaAlvoKg, repeticoes: primeiroNumero(p.repsAlvo) ?? 10 };
}

/** "60 kg × 10, 10, 8" quando a carga é a mesma; "60×10 · 62,5×8" quando muda; "12, 10 reps" sem carga. */
export function resumirSeries(series: CargaReps[]) {
  if (series.length === 0) return '';
  const reps = series.map((s) => s.repeticoes).join(', ');
  const mesmaCarga = series.every((s) => s.cargaKg === series[0].cargaKg);
  if (mesmaCarga) {
    return series[0].cargaKg == null ? `${reps} reps` : `${formatarNumero(series[0].cargaKg, 2)} kg × ${reps}`;
  }
  return series
    .map((s) => (s.cargaKg == null ? `${s.repeticoes}` : `${formatarNumero(s.cargaKg, 2)}×${s.repeticoes}`))
    .join(' · ');
}

/** Soma de carga × repetições (séries sem carga não entram). */
export function volume(series: CargaReps[]) {
  return series.reduce((total, s) => total + (s.cargaKg ?? 0) * s.repeticoes, 0);
}

/**
 * Onde continuar um treino interrompido: no exercício da última série feita,
 * ou no seguinte se ele já foi completado. Exercícios pulados antes ficam para trás.
 */
export function posicaoDeRetomada(
  ficha: { id: string; seriesAlvo: number }[],
  series: { treinoExercicioId: string | null; concluidaEm: number }[],
) {
  const doTreino = series.filter((s) => ficha.some((e) => e.id === s.treinoExercicioId));
  if (doTreino.length === 0) return 0;

  const ultima = doTreino.reduce((a, b) => (b.concluidaEm >= a.concluidaEm ? b : a));
  const indice = ficha.findIndex((e) => e.id === ultima.treinoExercicioId);
  const feitas = doTreino.filter((s) => s.treinoExercicioId === ultima.treinoExercicioId).length;
  if (feitas < ficha[indice].seriesAlvo) return indice;
  return Math.min(indice + 1, ficha.length - 1);
}
