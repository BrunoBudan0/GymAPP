/** Nomes das fontes copiadas para o widget pelo plugin (ver app.json). */
export const FONTES_WIDGET = {
  numero: 'BarlowCondensed_700Bold',
  texto: 'Barlow_400Regular',
  forte: 'Barlow_600SemiBold',
};

// Widgets com fundo transparente: o conteúdo fica em caixas cinza levemente translúcidas,
// para continuar legível sobre papéis de parede claros.
export const CAIXA = 'rgba(24, 24, 26, 0.72)' as const;
export const CAIXA_AGUA = 'rgba(30, 42, 54, 0.85)' as const;

export const COR = {
  texto: '#F5F5F2',
  secundario: '#B4B4B9', // um pouco mais claro que no app: o fundo do widget é translúcido
  treino: '#C6F432',
  agua: '#4DA8FF',
  aguaTexto: '#8CC6FF',
  laranja: '#FF9F43',
  preto: '#000000',
} as const;

/**
 * Anel de progresso como SVG (o widget não usa react-native-svg, só uma string SVG).
 * `disco`: círculo escuro translúcido atrás, para o texto do meio ficar legível.
 */
export function anelSvg(
  progresso: number,
  cor: string,
  trilho: string,
  tamanho: number,
  espessura: number,
  disco = false,
) {
  const centro = tamanho / 2;
  const raio = (tamanho - espessura) / 2;
  const circunferencia = 2 * Math.PI * raio;
  const preenchido = Math.min(Math.max(progresso, 0), 1) * circunferencia;
  const fundo = disco
    ? `<circle cx="${centro}" cy="${centro}" r="${centro}" fill="#000000" fill-opacity="0.55"/>`
    : '';
  const arco =
    preenchido > 0
      ? `<circle cx="${centro}" cy="${centro}" r="${raio}" fill="none" stroke="${cor}" stroke-width="${espessura}" stroke-linecap="round" stroke-dasharray="${preenchido.toFixed(2)} ${circunferencia.toFixed(2)}" transform="rotate(-90 ${centro} ${centro})"/>`
      : '';
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${tamanho}" height="${tamanho}" viewBox="0 0 ${tamanho} ${tamanho}">` +
    fundo +
    `<circle cx="${centro}" cy="${centro}" r="${raio}" fill="none" stroke="${trilho}" stroke-width="${espessura}"/>` +
    arco +
    '</svg>'
  );
}

/** Barras de água por dia (altura limitada à meta) com a linha da meta no topo. */
export function barrasSvg(valores: number[], meta: number, largura: number, altura: number) {
  const vao = 6;
  const larguraBarra = Math.max(4, (largura - vao * (valores.length - 1)) / valores.length);
  const barras = valores
    .map((v, i) => {
      const h = v > 0 ? Math.max(4, Math.min(v / meta, 1) * (altura - 2)) : 3;
      const cor = v === 0 ? '#2A2A2E' : v >= meta ? COR.agua : '#2D5C88';
      const x = i * (larguraBarra + vao);
      return `<rect x="${x.toFixed(1)}" y="${(altura - h).toFixed(1)}" width="${larguraBarra.toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="${cor}"/>`;
    })
    .join('');
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="0 0 ${largura} ${altura}">` +
    `<line x1="0" y1="1" x2="${largura}" y2="1" stroke="#5A5A62" stroke-width="1" stroke-dasharray="4 4"/>` +
    barras +
    '</svg>'
  );
}
