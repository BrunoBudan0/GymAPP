import type { StackScreenProps } from '@react-navigation/stack';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { BotaoIcone } from '../../components/Botao';
import { Tela } from '../../components/Tela';
import { exercicios, seriesRealizadas, sessoes, treinos } from '../../db/schema';
import { useConsulta } from '../../db/useConsulta';
import { dataPorExtenso, duracao, hora } from '../../lib/datas';
import { formatarInteiro } from '../../lib/texto';
import type { TreinoParams } from '../../navegacao/tipos';
import { cores, fontes, tipografia } from '../../theme';
import { FormSerie } from '../treinos/FormSerie';
import { resumirSeries, volume } from '../treinos/logica';
import { atualizarSerie, excluirSerie, type SerieRealizada } from '../treinos/series';
import { buscarDetalheSessao, excluirSessao } from './repo';

type Props = StackScreenProps<TreinoParams, 'DetalheSessao'>;

export function DetalheSessaoScreen({ navigation, route }: Props) {
  const { sessaoId } = route.params;
  const detalhe = useConsulta(
    () => buscarDetalheSessao(sessaoId),
    [sessoes, seriesRealizadas, exercicios, treinos],
    [sessaoId],
  );
  const [corrigindo, setCorrigindo] = useState<SerieRealizada | null>(null);

  function confirmarExclusao() {
    Alert.alert(
      'Excluir este treino do histórico?',
      'Ele sai do histórico, dos gráficos e da contagem da semana. Os outros treinos não mudam.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            await excluirSessao(sessaoId);
            navigation.goBack();
          },
        },
      ],
    );
  }

  const fim = detalhe?.finalizadaEm;
  return (
    <Tela preta>
      <View style={styles.barra}>
        <BotaoIcone icone="chevron-left" rotulo="Voltar" fundo={cores.superficieTreino} onPress={() => navigation.goBack()} />
        <BotaoIcone icone="trash-2" rotulo="Excluir treino do histórico" fundo={cores.superficieTreino} cor={cores.perigo} onPress={confirmarExclusao} />
      </View>

      {detalhe ? (
        <>
          <View style={styles.titulo}>
            <Text style={tipografia.tituloTela}>{detalhe.nomeTreino ?? 'Treino livre'}</Text>
            <Text style={tipografia.secundario}>
              {dataPorExtenso(new Date(detalhe.iniciadaEm))} · {hora(detalhe.iniciadaEm)}
              {fim ? `–${hora(fim)}` : ''}
            </Text>
          </View>

          <View style={styles.linha}>
            <Numero rotulo="DURAÇÃO" valor={fim ? duracao((fim - detalhe.iniciadaEm) / 1000) : '—'} />
            <Numero rotulo="SÉRIES" valor={String(detalhe.series.length)} />
            <Numero rotulo="VOLUME" valor={`${formatarInteiro(volume(detalhe.series))} kg`} />
          </View>

          {detalhe.grupos.map((grupo) => (
            <View key={grupo.exercicioId} style={styles.exercicio}>
              <View style={styles.cabecalhoExercicio}>
                <Pressable
                  accessibilityRole="link"
                  onPress={() => navigation.navigate('DetalheExercicio', { exercicioId: grupo.exercicioId })}
                  style={styles.flex}
                >
                  <Text style={tipografia.corpoForte}>{grupo.nome}</Text>
                </Pressable>
                <Text style={tipografia.secundario}>{resumirSeries(grupo.series)}</Text>
              </View>
              {grupo.series.map((s, i) => (
                <Pressable
                  key={s.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Corrigir série ${i + 1} de ${grupo.nome}`}
                  onPress={() => setCorrigindo(s)}
                  style={styles.serie}
                >
                  <Text style={styles.numeroSerie}>{i + 1}</Text>
                  <Text style={[tipografia.corpo, styles.flex]}>{resumirSeries([s])}</Text>
                  <Text style={tipografia.secundario}>{hora(s.concluidaEm)}</Text>
                </Pressable>
              ))}
            </View>
          ))}
        </>
      ) : null}

      <FormSerie
        key={corrigindo?.id ?? 'nenhuma'}
        serie={corrigindo}
        titulo="Corrigir série"
        aoFechar={() => setCorrigindo(null)}
        aoSalvar={async (campos) => {
          if (corrigindo) await atualizarSerie(corrigindo.id, campos);
          setCorrigindo(null);
        }}
        aoExcluir={async () => {
          if (corrigindo) await excluirSerie(corrigindo.id);
          setCorrigindo(null);
        }}
      />
    </Tela>
  );
}

function Numero({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <View style={styles.numero}>
      <Text style={tipografia.rotulo}>{rotulo}</Text>
      <Text style={styles.valor}>{valor}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  barra: { flexDirection: 'row', justifyContent: 'space-between' },
  titulo: { gap: 4 },
  linha: { flexDirection: 'row', gap: 10 },
  flex: { flex: 1 },
  numero: { flex: 1, backgroundColor: cores.superficieTreino, borderRadius: 18, padding: 14, gap: 4 },
  valor: { fontFamily: fontes.numero, fontSize: 24, color: cores.texto },
  exercicio: { backgroundColor: cores.superficieTreino, borderRadius: 20, padding: 16, gap: 4 },
  cabecalhoExercicio: { gap: 2, marginBottom: 6 },
  serie: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: cores.divisor,
  },
  numeroSerie: { width: 20, fontFamily: fontes.numero, fontSize: 18, color: cores.textoSecundario },
});
