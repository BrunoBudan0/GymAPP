import { Feather } from '@expo/vector-icons';
import type { StackScreenProps } from '@react-navigation/stack';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BotaoIcone } from '../../components/Botao';
import { Pilulas } from '../../components/Pilulas';
import { Tela } from '../../components/Tela';
import { Vazio } from '../../components/Vazio';
import { exercicios, seriesRealizadas, sessoes, treinos } from '../../db/schema';
import { useConsulta } from '../../db/useConsulta';
import { diaDaSemanaCurto, duracao, quandoRelativo } from '../../lib/datas';
import { formatarInteiro, formatarNumero } from '../../lib/texto';
import type { TreinoParams } from '../../navegacao/tipos';
import { cores, fontes, raios, tipografia } from '../../theme';
import { agruparPorMes } from './logica';
import { listarExerciciosComHistorico, listarSessoesConcluidas } from './repo';

type Props = StackScreenProps<TreinoParams, 'Historico'>;
type Aba = 'treinos' | 'exercicios';

export function HistoricoScreen({ navigation, route }: Props) {
  const [aba, setAba] = useState<Aba>(route.params?.aba ?? 'treinos');
  const lista = useConsulta(listarSessoesConcluidas, [sessoes, seriesRealizadas, treinos]);
  const porExercicio = useConsulta(listarExerciciosComHistorico, [seriesRealizadas, sessoes, exercicios]);

  return (
    <Tela preta>
      <View style={styles.barra}>
        <BotaoIcone icone="chevron-left" rotulo="Voltar" fundo={cores.superficieTreino} onPress={() => navigation.goBack()} />
      </View>
      <Text style={tipografia.tituloTela}>Histórico</Text>
      <Pilulas<Aba>
        opcoes={[
          { valor: 'treinos', rotulo: 'Treinos' },
          { valor: 'exercicios', rotulo: 'Exercícios' },
        ]}
        selecionado={aba}
        aoEscolher={setAba}
      />

      {aba === 'treinos' ? (
        <>
          {lista?.length === 0 ? (
            <Vazio icone="calendar" titulo="Nenhum treino concluído" texto="Os treinos aparecem aqui assim que você registrar séries." />
          ) : null}
          {agruparPorMes(lista ?? [], (s) => s.iniciadaEm).map((grupo) => (
            <View key={grupo.titulo} style={styles.grupo}>
              <Text style={tipografia.rotulo}>{grupo.titulo}</Text>
              {grupo.itens.map((s) => (
                <Pressable
                  key={s.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Ver ${s.nomeTreino ?? 'treino'} de ${new Date(s.iniciadaEm).toLocaleDateString('pt-BR')}`}
                  onPress={() => navigation.navigate('DetalheSessao', { sessaoId: s.id })}
                  style={({ pressed }) => [styles.card, pressed && styles.pressionado]}
                >
                  <View style={styles.data}>
                    <Text style={styles.diaNumero}>{new Date(s.iniciadaEm).getDate()}</Text>
                    <Text style={styles.diaSemana}>{diaDaSemanaCurto(s.iniciadaEm)}</Text>
                  </View>
                  <View style={styles.flex}>
                    <Text style={tipografia.corpoForte}>{s.nomeTreino ?? 'Treino livre'}</Text>
                    <Text style={tipografia.secundario}>
                      {s.finalizadaEm ? `${duracao((s.finalizadaEm - s.iniciadaEm) / 1000)} · ` : ''}
                      {s.totalSeries} séries
                      {s.volume > 0 ? ` · ${formatarInteiro(s.volume)} kg` : ''}
                    </Text>
                  </View>
                  <Feather name="chevron-right" size={20} color={cores.textoInativo} />
                </Pressable>
              ))}
            </View>
          ))}
        </>
      ) : (
        <>
          {porExercicio?.length === 0 ? (
            <Vazio icone="trending-up" titulo="Sem dados ainda" texto="A evolução de cada exercício aparece depois do primeiro treino." />
          ) : null}
          {porExercicio?.map((e) => (
            <Pressable
              key={e.id}
              accessibilityRole="button"
              accessibilityLabel={`Ver evolução de ${e.nome}`}
              onPress={() => navigation.navigate('DetalheExercicio', { exercicioId: e.id })}
              style={({ pressed }) => [styles.card, pressed && styles.pressionado]}
            >
              <View style={styles.flex}>
                <Text style={tipografia.corpoForte}>{e.nome}</Text>
                <Text style={tipografia.secundario}>
                  {e.totalSessoes} treino{e.totalSessoes === 1 ? '' : 's'} · último {quandoRelativo(e.ultimaVez)}
                </Text>
              </View>
              {e.cargaMax != null ? <Text style={styles.carga}>{formatarNumero(e.cargaMax, 2)} kg</Text> : null}
              <Feather name="chevron-right" size={20} color={cores.textoInativo} />
            </Pressable>
          ))}
        </>
      )}
    </Tela>
  );
}

const styles = StyleSheet.create({
  barra: { flexDirection: 'row' },
  grupo: { gap: 8, marginTop: 6 },
  card: {
    backgroundColor: cores.superficieTreino,
    borderRadius: raios.card - 4,
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  pressionado: { opacity: 0.8 },
  data: { width: 40, alignItems: 'center' },
  diaNumero: { fontFamily: fontes.numero, fontSize: 28, lineHeight: 30, color: cores.texto },
  diaSemana: { fontFamily: fontes.textoForte, fontSize: 11, letterSpacing: 1, color: cores.textoSecundario },
  flex: { flex: 1, gap: 2 },
  carga: { fontFamily: fontes.numero, fontSize: 22, color: cores.treino },
});
