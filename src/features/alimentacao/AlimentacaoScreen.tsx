import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Botao, BotaoIcone } from '../../components/Botao';
import { Campo, Folha } from '../../components/Folha';
import { Pilulas } from '../../components/Pilulas';
import { Tela } from '../../components/Tela';
import { Vazio } from '../../components/Vazio';
import { refeicoes } from '../../db/schema';
import { useConsulta } from '../../db/useConsulta';
import { dataDoDia, dataPorExtenso, deslocarDias, diaLocal, hora, useDiaAtual } from '../../lib/datas';
import type { AbasParams } from '../../navegacao/tipos';
import { cores, fontes, raios, tipografia } from '../../theme';
import { excluirRefeicao, listarRefeicoes, salvarRefeicao } from './repo';

type Props = BottomTabScreenProps<AbasParams, 'Alimentacao'>;
type Refeicao = Awaited<ReturnType<typeof listarRefeicoes>>[number];

const SUGESTOES = ['Café da manhã', 'Almoço', 'Lanche', 'Jantar', 'Ceia'];

export function AlimentacaoScreen({ route }: Props) {
  const hoje = useDiaAtual();
  // Quantos dias para trás está sendo visto (0 = hoje)
  const [diasAtras, setDiasAtras] = useState(0);
  const dataVista = deslocarDias(dataDoDia(hoje), -diasAtras);
  const dia = diaLocal(dataVista);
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
    if (!pedidoNova) return;
    setDiasAtras(0);
    abrir(null);
  }, [pedidoNova]);

  async function salvar() {
    if (!nome.trim() || !itens.trim()) {
      Alert.alert('Preencha os campos', 'Informe a refeição e o que você comeu.');
      return;
    }
    await salvarRefeicao({ nome, itens }, alvo?.id, diasAtras > 0 ? dia : undefined);
    setAberto(false);
  }

  const tituloDia = diasAtras === 0 ? 'Hoje' : diasAtras === 1 ? 'Ontem' : dataPorExtenso(dataVista);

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
      <Text style={tipografia.tituloTela}>Alimentação</Text>
      <View style={styles.navegaDia}>
        <BotaoIcone
          icone="chevron-left"
          rotulo="Dia anterior"
          onPress={() => setDiasAtras(diasAtras + 1)}
        />
        <View style={styles.centroDia}>
          <Text style={tipografia.corpoForte}>{tituloDia}</Text>
          {diasAtras <= 1 ? <Text style={tipografia.secundario}>{dataPorExtenso(dataVista)}</Text> : null}
        </View>
        <BotaoIcone
          icone="chevron-right"
          rotulo="Próximo dia"
          cor={diasAtras === 0 ? cores.textoInativo : cores.texto}
          onPress={() => setDiasAtras(Math.max(0, diasAtras - 1))}
        />
      </View>

      {lista?.length === 0 ? (
        <Vazio
          icone="coffee"
          titulo={diasAtras === 0 ? 'Nada registrado hoje' : 'Nada registrado neste dia'}
          texto={
            diasAtras === 0
              ? 'Anote o que você comeu em cada refeição. Simples, sem contar calorias.'
              : 'Esqueceu de anotar? Dá para registrar aqui mesmo.'
          }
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
        <Pilulas
          opcoes={SUGESTOES.map((s) => ({ valor: s, rotulo: s }))}
          selecionado={nome}
          aoEscolher={setNome}
          cor={cores.alimentacao}
        />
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
  navegaDia: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  centroDia: { flex: 1, alignItems: 'center' },
  card: {
    backgroundColor: cores.superficie,
    borderRadius: raios.card - 4,
    padding: 16,
    flexDirection: 'row',
    gap: 14,
  },
  hora: { width: 46, fontFamily: fontes.numeroMedio, fontSize: 20, color: cores.alimentacao },
  multilinha: { minHeight: 88, paddingVertical: 14, textAlignVertical: 'top' },
});
