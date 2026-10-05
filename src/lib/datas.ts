import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

const DIAS_SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const MESES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];
export const INICIAIS_SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']; // índice = getDay()

const doisDigitos = (n: number) => String(n).padStart(2, '0');

/** Data local no formato 'AAAA-MM-DD' (usada na coluna `dia`). */
export function diaLocal(data: Date | number = new Date()) {
  const d = new Date(data);
  return `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}`;
}

export function deslocarDias(data: Date, dias: number) {
  const d = new Date(data);
  d.setDate(d.getDate() + dias);
  return d;
}

/** Segunda-feira 00:00 da semana da data. */
export function inicioDaSemana(data: Date | number = new Date()) {
  const d = new Date(data);
  d.setHours(0, 0, 0, 0);
  const desdeSegunda = (d.getDay() + 6) % 7;
  return deslocarDias(d, -desdeSegunda);
}

/** 'AAAA-MM-DD' -> Date local nesse dia, com o horário de `horario` (padrão: agora). */
export function dataDoDia(dia: string, horario: Date = new Date()) {
  const [ano, mes, d] = dia.split('-').map(Number);
  return new Date(ano, mes - 1, d, horario.getHours(), horario.getMinutes(), horario.getSeconds());
}

/** "04/10" */
export function dataCurta(ms: number) {
  const d = new Date(ms);
  return `${doisDigitos(d.getDate())}/${doisDigitos(d.getMonth() + 1)}`;
}

/** "SÁB" */
export function diaDaSemanaCurto(ms: number) {
  return DIAS_SEMANA[new Date(ms).getDay()].slice(0, 3).toUpperCase();
}

/** "Sábado, 4 de outubro" */
export function dataPorExtenso(data: Date = new Date()) {
  return `${DIAS_SEMANA[data.getDay()]}, ${data.getDate()} de ${MESES[data.getMonth()]}`;
}

/** "14:20" */
export function hora(ms: number) {
  const d = new Date(ms);
  return `${doisDigitos(d.getHours())}:${doisDigitos(d.getMinutes())}`;
}

/** 72 -> "1:12"; 3725 -> "1:02:05" */
export function duracao(segundos: number) {
  const s = Math.max(0, Math.round(segundos));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const resto = doisDigitos(s % 60);
  return h > 0 ? `${h}:${doisDigitos(m)}:${resto}` : `${m}:${resto}`;
}

/** Segunda a domingo da semana da data: [{ dia: 'AAAA-MM-DD', inicial: 'S' }, …] */
export function diasDaSemana(referencia: Date | number = new Date()) {
  const segunda = inicioDaSemana(referencia);
  return Array.from({ length: 7 }, (_, i) => {
    const data = deslocarDias(segunda, i);
    return { dia: diaLocal(data), inicial: INICIAIS_SEMANA[data.getDay()] };
  });
}

/** "hoje", "ontem", "há 3 dias" (por dia do calendário, não por 24 h). */
export function quandoRelativo(ms: number, referencia: Date = new Date()) {
  const meiaNoite = (d: Date | number) => {
    const copia = new Date(d);
    copia.setHours(0, 0, 0, 0);
    return copia.getTime();
  };
  const dias = Math.round((meiaNoite(referencia) - meiaNoite(ms)) / 86_400_000);
  if (dias <= 0) return 'hoje';
  if (dias === 1) return 'ontem';
  return `há ${dias} dias`;
}

/** Dia local atual, que muda sozinho na virada do dia ou ao voltar para o app. */
export function useDiaAtual() {
  const [dia, setDia] = useState(diaLocal);

  useEffect(() => {
    const atualizar = () => setDia(diaLocal());
    const amanha = deslocarDias(new Date(), 1);
    amanha.setHours(0, 0, 1, 0);
    const timer = setTimeout(atualizar, amanha.getTime() - Date.now());
    const inscricao = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') atualizar();
    });
    return () => {
      clearTimeout(timer);
      inscricao.remove();
    };
  }, [dia]);

  return dia;
}
