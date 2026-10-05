import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Botao } from '../../components/Botao';
import { Campo, Folha } from '../../components/Folha';
import { Tela } from '../../components/Tela';
import { Vazio } from '../../components/Vazio';
import { refeicoes } from '../../db/schema';
import { useConsulta } from '../../db/useConsulta';
import { dataPorExtenso, hora, useDiaAtual } from '../../lib/datas';
import type { AbasParams } from '../../navegacao/tipos';
import { cores, fontes, raios, tipografia } from '../../theme';
import { excluirRefeicao, listarRefeicoes, salvarRefeicao } from './repo';

type Props = BottomTabScreenProps<AbasParams, 'Alimentacao'>;
type Refeicao = Awaited<ReturnType<typeof listarRefeicoes>>[number];

const SUGESTOES = ['Café da manhã', 'Almoço', 'Lanche', 'Jantar', 'Ceia'];

export function AlimentacaoScreen({ route }: Props) {
  const dia = useDiaAtual();
  const lista = useConsulta(() => listarRefeicoes(dia), [refeicoes], [dia]);

  const [aberto, setAberto] = useState(false);
  const [alvo, setAlvo] = useState<Refeicao | null>(null);
  const [nome, setNome] = useState('');
  const [itens, setItens] = useState('');

  function abrir(refeicao: Refeicao | null) {
    setAlvo(refeicao);
    setNome(refeicao?.nome ?? '');
    setItens(refeicao?.itens ?? '');
    setAberto(true);
  }

  // A Home pede "nova refeição" mandando um carimbo de tempo
  const pedidoNova = route.params?.novaRefeicao;
  useEffect(() => {
    if (pedidoNova) abrir(null);
  }, [pedidoNova]);

  async function salvar() {
    if (!nome.trim() || !itens.trim()) {
      Alert.alert('Preencha os campos', 'Informe a refeição e o que você comeu.');
      return;
    }
    await salvarRefeicao({ nome, itens }, alvo?.id);
    setAberto(false);
  }

  function confirmarExclusao() {
    if (!alvo) return;
    Alert.alert('Excluir refeição?', `"${alvo.nome}" sai do registro de hoje.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          await excluirRefeicao(alvo.id);
          setAberto(false);
        },
      },
    ]);
  }

  return (
    <Tela
      rodape={
        <Botao
          titulo="Registrar refeição"
          icone="plus"
          cor={cores.alimentacao}
          onPress={() => abrir(null)}
        />
      }
    >
      <View style={styles.cabecalho}>
        <Text style={tipografia.tituloTela}>Alimentação</Text>
        <Text style={tipografia.secundario}>{dataPorExtenso()}</Text>
      </View>

      {lista?.length === 0 ? (
        <Vazio
          icone="coffee"
          titulo="Nada registrado hoje"
          texto="Anote o que você comeu em cada refeição. Simples, sem contar calorias."
        />
      ) : null}

      {lista?.map((r) => (
        <Pressable
          key={r.id}
          accessibilityRole="button"
          accessibilityLabel={`Editar ${r.nome}`}
          onPress={() => abrir(r)}
          style={({ pressed }) => [styles.card, pressed && { opacity: 0.8 }]}
        >
          <Text style={styles.hora}>{hora(r.registradoEm)}</Text>
          <View style={styles.flex}>
            <Text style={tipografia.corpoForte}>{r.nome}</Text>
            <Text style={tipografia.secundario}>{r.itens}</Text>
          </View>
        </Pressable>
      ))}

      <Folha
        visivel={aberto}
        titulo={alvo ? 'Editar refeição' : 'Nova refeição'}
        aoFechar={() => setAberto(false)}
      >
        <View style={styles.sugestoes}>
          {SUGESTOES.map((s) => {
            const ativa = nome === s;
            return (
              <Pressable
                key={s}
                accessibilityRole="button"
                accessibilityState={{ selected: ativa }}
                onPress={() => setNome(s)}
                style={[styles.sugestao, ativa && styles.sugestaoAtiva]}
              >
                <Text style={[styles.textoSugestao, ativa && styles.textoSugestaoAtiva]}>{s}</Text>
              </Pressable>
            );
          })}
        </View>
        <Campo rotulo="Refeição" placeholder="Ex.: Almoço" value={nome} onChangeText={setNome} />
        <Campo
          rotulo="O que você comeu"
          placeholder="Ex.: arroz, feijão, frango e salada"
          value={itens}
          onChangeText={setItens}
          multiline
          style={styles.multilinha}
        />
        <Botao titulo="Salvar" cor={cores.alimentacao} onPress={salvar} />
        {alvo ? (
          <Botao titulo="Excluir refeição" variante="perigo" altura={48} onPress={confirmarExclusao} />
        ) : null}
      </Folha>
    </Tela>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  cabecalho: { gap: 2, marginBottom: 4 },
  card: {
    backgroundColor: cores.superficie,
    borderRadius: raios.card - 4,
    padding: 16,
    flexDirection: 'row',
    gap: 14,
  },
  hora: { width: 46, fontFamily: fontes.numeroMedio, fontSize: 20, color: cores.alimentacao },
  sugestoes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sugestao: {
    backgroundColor: cores.elevada,
    borderRadius: raios.pilula,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  sugestaoAtiva: { backgroundColor: cores.alimentacao },
  textoSugestao: { fontFamily: fontes.textoMedio, fontSize: 15, color: cores.texto },
  textoSugestaoAtiva: { color: cores.preto },
  multilinha: { minHeight: 88, paddingVertical: 14, textAlignVertical: 'top' },
});
