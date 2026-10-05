/** Nomes das fontes copiadas para o widget pelo plugin (ver app.json). */
export const FONTES_WIDGET = {
  numero: 'BarlowCondensed_700Bold',
  texto: 'Barlow_400Regular',
  forte: 'Barlow_600SemiBold',
};

/** Anel de progresso como SVG (o widget não usa react-native-svg, só uma string SVG). */
export function anelSvg(progresso: number, cor: string, trilho: string, tamanho: number, espessura: number) {
  const centro = tamanho / 2;
  const raio = (tamanho - espessura) / 2;
  const circunferencia = 2 * Math.PI * raio;
  const preenchido = Math.min(Math.max(progresso, 0), 1) * circunferencia;
  const arco =
    preenchido > 0
      ? `<circle cx="${centro}" cy="${centro}" r="${raio}" fill="none" stroke="${cor}" stroke-width="${espessura}" stroke-linecap="round" stroke-dasharray="${preenchido.toFixed(2)} ${circunferencia.toFixed(2)}" transform="rotate(-90 ${centro} ${centro})"/>`
      : '';
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${tamanho}" height="${tamanho}" viewBox="0 0 ${tamanho} ${tamanho}">` +
    `<circle cx="${centro}" cy="${centro}" r="${raio}" fill="none" stroke="${trilho}" stroke-width="${espessura}"/>` +
    arco +
    '</svg>'
  );
}
