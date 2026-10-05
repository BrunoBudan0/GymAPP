import { Pressable, StyleSheet, Text, View } from 'react-native';

import { cores, fontes, raios } from '../theme';

type Props<T> = {
  opcoes: { valor: T; rotulo: string }[];
  selecionado: T | null;
  aoEscolher: (valor: T) => void;
  /** Cor da pílula selecionada (texto fica preto). */
  cor?: string;
};

/** Grupo de opções em pílulas, uma selecionada por vez. */
export function Pilulas<T>({ opcoes, selecionado, aoEscolher, cor = cores.treino }: Props<T>) {
  return (
    <View style={styles.grupo}>
      {opcoes.map((opcao) => {
        const ativa = opcao.valor === selecionado;
        return (
          <Pressable
            key={opcao.rotulo}
            accessibilityRole="button"
            accessibilityState={{ selected: ativa }}
            onPress={() => aoEscolher(opcao.valor)}
            style={[styles.pilula, ativa && { backgroundColor: cor }]}
          >
            <Text style={[styles.texto, ativa && styles.textoAtivo]}>{opcao.rotulo}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pilula: {
    backgroundColor: cores.elevada,
    borderRadius: raios.pilula,
    paddingHorizontal: 16,
    minHeight: 44,
    justifyContent: 'center',
  },
  texto: { fontFamily: fontes.textoMedio, fontSize: 15, color: cores.texto },
  textoAtivo: { color: cores.preto, fontFamily: fontes.textoForte },
});
