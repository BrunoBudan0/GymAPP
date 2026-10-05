import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Botao } from '../../components/Botao';
import { Campo, Folha } from '../../components/Folha';
import { formatarNumero, lerDecimal, lerInteiro, normalizar } from '../../lib/texto';
import { cores, fontes, raios } from '../../theme';
import type { DadosExercicio, ExercicioDaFicha } from './repo';

type Props = {
  visivel: boolean;
  /** null = novo exercício */
  inicial: ExercicioDaFicha | null;
  catalogo: { id: string; nome: string; chave: string }[];
  aoSalvar: (dados: DadosExercicio) => void;
  aoRemover?: () => void;
  aoFechar: () => void;
};

/** Monte com uma `key` diferente a cada abertura para reiniciar os campos. */
export function FormExercicio({ visivel, inicial, catalogo, aoSalvar, aoRemover, aoFechar }: Props) {
  const [nome, setNome] = useState(inicial?.nome ?? '');
  const [series, setSeries] = useState(String(inicial?.seriesAlvo ?? 3));
  const [reps, setReps] = useState(inicial?.repsAlvo ?? '10');
  const [carga, setCarga] = useState(
    inicial?.cargaAlvoKg != null ? formatarNumero(inicial.cargaAlvoKg, 2) : '',
  );
  const [descansoSeries, setDescansoSeries] = useState(String(inicial?.descansoSeriesS ?? 90));
  const [descansoApos, setDescansoApos] = useState(String(inicial?.descansoAposS ?? 120));

  const chave = normalizar(nome);
  const sugestoes = chave
    ? catalogo.filter((e) => e.chave.includes(chave) && e.chave !== chave).slice(0, 4)
    : [];

  function salvar() {
    const seriesAlvo = lerInteiro(series);
    const cargaAlvoKg = lerDecimal(carga);
    const descansoSeriesS = lerInteiro(descansoSeries);
    const descansoAposS = lerInteiro(descansoApos);

    const erro = !nome.trim()
      ? 'Informe o nome do exercício.'
      : !seriesAlvo || seriesAlvo < 1 || seriesAlvo > 20
        ? 'Séries deve ser um número entre 1 e 20.'
        : !reps.trim()
          ? 'Informe as repetições (ex.: 10 ou 8-12).'
          : carga.trim() && (cargaAlvoKg === null || cargaAlvoKg < 0)
            ? 'Carga inválida. Use números, como 62,5.'
            : descansoSeriesS === null || descansoSeriesS < 0 || descansoAposS === null || descansoAposS < 0
              ? 'Os descansos devem ser números em segundos.'
              : null;
    if (erro) {
      Alert.alert('Confira os campos', erro);
      return;
    }

    aoSalvar({
      nome,
      seriesAlvo: seriesAlvo!,
      repsAlvo: reps,
      cargaAlvoKg,
      descansoSeriesS: descansoSeriesS!,
      descansoAposS: descansoAposS!,
    });
  }

  function confirmarRemocao() {
    Alert.alert('Remover exercício?', `"${inicial?.nome}" sai deste treino.`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Remover', style: 'destructive', onPress: aoRemover },
    ]);
  }

  return (
    <Folha
      visivel={visivel}
      titulo={inicial ? 'Editar exercício' : 'Novo exercício'}
      aoFechar={aoFechar}
    >
      <View style={styles.grupo}>
        <Campo
          rotulo="Exercício"
          placeholder="Ex.: Remada curvada"
          value={nome}
          onChangeText={setNome}
          autoFocus={!inicial}
          autoCapitalize="sentences"
        />
        {sugestoes.length ? (
          <View style={styles.sugestoes}>
            {sugestoes.map((s) => (
              <Pressable
                key={s.id}
                accessibilityRole="button"
                onPress={() => setNome(s.nome)}
                style={styles.sugestao}
              >
                <Text style={styles.textoSugestao}>{s.nome}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>

      <View style={styles.linha}>
        <View style={styles.coluna}>
          <Campo rotulo="Séries" keyboardType="number-pad" value={series} onChangeText={setSeries} />
        </View>
        <View style={styles.coluna}>
          <Campo rotulo="Repetições" placeholder="10 ou 8-12" value={reps} onChangeText={setReps} />
        </View>
      </View>

      <Campo
        rotulo="Carga alvo (opcional)"
        keyboardType="decimal-pad"
        placeholder="Ex.: 60"
        sufixo="kg"
        value={carga}
        onChangeText={setCarga}
      />

      <View style={styles.linha}>
        <View style={styles.coluna}>
          <Campo
            rotulo="Descanso séries"
            keyboardType="number-pad"
            sufixo="s"
            value={descansoSeries}
            onChangeText={setDescansoSeries}
          />
        </View>
        <View style={styles.coluna}>
          <Campo
            rotulo="Descanso após"
            keyboardType="number-pad"
            sufixo="s"
            value={descansoApos}
            onChangeText={setDescansoApos}
          />
        </View>
      </View>

      <Botao titulo="Salvar" onPress={salvar} />
      {inicial && aoRemover ? (
        <Botao titulo="Remover do treino" variante="perigo" altura={48} onPress={confirmarRemocao} />
      ) : null}
    </Folha>
  );
}

const styles = StyleSheet.create({
  grupo: { gap: 10 },
  linha: { flexDirection: 'row', gap: 12 },
  coluna: { flex: 1 },
  sugestoes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sugestao: {
    backgroundColor: cores.elevada,
    borderRadius: raios.pilula,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  textoSugestao: { fontFamily: fontes.textoMedio, fontSize: 15, color: cores.texto },
});
