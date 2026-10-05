import { StyleSheet, Text, TextInput, View } from 'react-native';

import { formatarNumero, lerDecimal } from '../lib/texto';
import { cores, fontes, tipografia } from '../theme';
import { BotaoIcone } from './Botao';

type Props = {
  rotulo: string;
  valor: string;
  aoMudar: (valor: string) => void;
  passo: number;
  /** Aceita casas decimais (carga) ou só inteiros (repetições). */
  decimal?: boolean;
  /** Ao chegar a zero, o campo fica vazio (ex.: exercício sem carga). */
  zeroVazio?: boolean;
};

/** Controle − valor + com o número editável direto pelo teclado. */
export function Stepper({ rotulo, valor, aoMudar, passo, decimal, zeroVazio }: Props) {
  function mudar(direcao: 1 | -1) {
    const atual = lerDecimal(valor) ?? 0;
    const novo = Math.max(0, atual + direcao * passo);
    aoMudar(novo === 0 && zeroVazio ? '' : formatarNumero(novo, 2));
  }

  return (
    <View style={styles.caixa}>
      <Text style={tipografia.rotulo}>{rotulo}</Text>
      <View style={styles.linha}>
        <BotaoIcone
          icone="minus"
          rotulo={`Diminuir ${rotulo.toLowerCase()}`}
          fundo={cores.controle}
          tamanho={44}
          onPress={() => mudar(-1)}
        />
        <TextInput
          accessibilityLabel={rotulo}
          value={valor}
          onChangeText={aoMudar}
          keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
          selectTextOnFocus
          placeholder="—"
          placeholderTextColor={cores.textoInativo}
          selectionColor={cores.treino}
          style={styles.numero}
        />
        <BotaoIcone
          icone="plus"
          rotulo={`Aumentar ${rotulo.toLowerCase()}`}
          fundo={cores.controle}
          tamanho={44}
          onPress={() => mudar(1)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  caixa: { flex: 1, backgroundColor: cores.superficieTreino, borderRadius: 20, padding: 14, gap: 8 },
  linha: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  numero: {
    flex: 1,
    minWidth: 0,
    padding: 0,
    textAlign: 'center',
    fontFamily: fontes.numero,
    fontSize: 40,
    color: cores.texto,
  },
});
