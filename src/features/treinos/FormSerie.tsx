import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { Botao } from '../../components/Botao';
import { Campo, Folha } from '../../components/Folha';
import { formatarNumero, lerDecimal, lerInteiro } from '../../lib/texto';
import type { CargaReps, SerieRealizada } from './series';

type Props = {
  serie: SerieRealizada | null;
  titulo: string;
  aoSalvar: (campos: CargaReps) => void;
  aoExcluir: () => void;
  aoFechar: () => void;
};

/** Corrigir ou apagar uma série já registrada. Monte com key={serie.id}. */
export function FormSerie({ serie, titulo, aoSalvar, aoExcluir, aoFechar }: Props) {
  const [carga, setCarga] = useState(serie?.cargaKg != null ? formatarNumero(serie.cargaKg, 2) : '');
  const [reps, setReps] = useState(serie ? String(serie.repeticoes) : '');

  function salvar() {
    const cargaKg = lerDecimal(carga);
    const repeticoes = lerInteiro(reps);
    if (repeticoes === null || repeticoes < 0 || (carga.trim() && (cargaKg === null || cargaKg < 0))) {
      Alert.alert('Confira os valores', 'Use números, como 62,5 kg e 10 repetições.');
      return;
    }
    aoSalvar({ cargaKg: cargaKg && cargaKg > 0 ? cargaKg : null, repeticoes });
  }

  function confirmarExclusao() {
    Alert.alert('Apagar esta série?', 'Ela sai do registro deste treino.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Apagar', style: 'destructive', onPress: aoExcluir },
    ]);
  }

  return (
    <Folha visivel={serie !== null} titulo={titulo} aoFechar={aoFechar}>
      <View style={styles.linha}>
        <View style={styles.coluna}>
          <Campo rotulo="Carga" sufixo="kg" keyboardType="decimal-pad" placeholder="—" value={carga} onChangeText={setCarga} />
        </View>
        <View style={styles.coluna}>
          <Campo rotulo="Repetições" keyboardType="number-pad" value={reps} onChangeText={setReps} />
        </View>
      </View>
      <Botao titulo="Salvar correção" onPress={salvar} />
      <Botao titulo="Apagar série" variante="perigo" altura={48} onPress={confirmarExclusao} />
    </Folha>
  );
}

const styles = StyleSheet.create({
  linha: { flexDirection: 'row', gap: 12 },
  coluna: { flex: 1 },
});
