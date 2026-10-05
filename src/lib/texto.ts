const ACENTOS: Record<string, string> = {
  á: 'a', à: 'a', â: 'a', ã: 'a', ä: 'a',
  é: 'e', è: 'e', ê: 'e', ë: 'e',
  í: 'i', ì: 'i', î: 'i', ï: 'i',
  ó: 'o', ò: 'o', ô: 'o', õ: 'o', ö: 'o',
  ú: 'u', ù: 'u', û: 'u', ü: 'u',
  ç: 'c', ñ: 'n',
};

/** "  Supino  Reto " e "supino reto" viram a mesma chave. */
export function normalizar(texto: string) {
  return texto
    .trim()
    .toLowerCase()
    .replace(/[áàâãäéèêëíìîïóòôõöúùûüçñ]/g, (c) => ACENTOS[c])
    .replace(/\s+/g, ' ');
}

/** Aceita "62,5" e "62.5". Retorna null se vazio ou inválido. */
export function lerDecimal(texto: string) {
  const limpo = texto.trim().replace(',', '.');
  if (!limpo) return null;
  const n = Number(limpo);
  return Number.isFinite(n) ? n : null;
}

export function lerInteiro(texto: string) {
  const n = lerDecimal(texto);
  return n === null ? null : Math.round(n);
}

/** 62.5 -> "62,5" */
export function formatarNumero(n: number, casas = 1) {
  return Number(n.toFixed(casas)).toString().replace('.', ',');
}

/** 4520.5 -> "4.521" (sem depender do Intl do aparelho) */
export function formatarInteiro(n: number) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** 1500 -> "1,5 L"; 250 -> "250 ml" */
export function formatarVolume(ml: number) {
  return ml >= 1000 ? `${formatarNumero(ml / 1000, 2)} L` : `${ml} ml`;
}
