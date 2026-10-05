import { StyleSheet } from 'react-native';

// Tokens do esboço aprovado (canvas "GymApp — Esboço de Design")
export const cores = {
  preto: '#000000', // fundo das telas de treino
  fundo: '#0A0A0B', // fundo do resto do app
  superficie: '#161618',
  superficieTreino: '#111113', // cards sobre o preto
  elevada: '#222225',
  controle: '#1C1C1F',
  borda: '#2E2E33',
  divisor: '#1E1E21',

  texto: '#F5F5F2',
  textoSecundario: '#A1A1A6',
  textoInativo: '#6E6E73',

  treino: '#C6F432',
  agua: '#4DA8FF',
  aguaSuave: '#1E2A36',
  aguaTexto: '#8CC6FF',
  aguaTrilho: '#1A222B',
  aguaAbaixoDaMeta: '#2D5C88',
  alimentacao: '#FF9F43',
  alimentacaoSuave: '#33261A',
  perigo: '#FF5A4E',
};

export const fontes = {
  numero: 'BarlowCondensed_700Bold',
  numeroMedio: 'BarlowCondensed_600SemiBold',
  texto: 'Barlow_400Regular',
  textoMedio: 'Barlow_500Medium',
  textoForte: 'Barlow_600SemiBold',
};

export const raios = { controle: 12, botao: 16, card: 24, pilula: 999 };

export const tipografia = StyleSheet.create({
  tituloTela: { fontFamily: fontes.numero, fontSize: 38, color: cores.texto },
  tituloCard: { fontFamily: fontes.numero, fontSize: 30, lineHeight: 32, color: cores.texto },
  rotulo: { fontFamily: fontes.textoForte, fontSize: 12, letterSpacing: 1.4, color: cores.textoSecundario },
  corpo: { fontFamily: fontes.texto, fontSize: 16, color: cores.texto },
  corpoForte: { fontFamily: fontes.textoForte, fontSize: 17, color: cores.texto },
  secundario: { fontFamily: fontes.texto, fontSize: 15, color: cores.textoSecundario },
});
