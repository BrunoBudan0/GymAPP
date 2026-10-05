import { Feather } from '@expo/vector-icons';
import type { StackScreenProps } from '@react-navigation/stack';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Botao, BotaoIcone } from '../../components/Botao';
import { Campo, Folha } from '../../components/Folha';
import { Tela } from '../../components/Tela';
import { Vazio } from '../../components/Vazio';
import { exercicios, treinoExercicios, treinos } from '../../db/schema';
import { useConsulta } from '../../db/useConsulta';
import { formatarNumero, normalizar } from '../../lib/texto';
import type { TreinoParams } from '../../navegacao/tipos';
import { cores, fontes, raios, tipografia } from '../../theme';
import { FormExercicio } from './FormExercicio';
import {
  buscarTreino,
  excluirTreino,
  listarCatalogo,
  listarExerciciosDaFicha,
  moverExercicioNaFicha,
  removerExercicioDaFicha,
  renomearExercicio,
  renomearTreino,
  salvarExercicioNaFicha,
  type DadosExercicio,
  type ExercicioDaFicha,
} from './repo';
import { estimarDuracaoMin } from './sessoes';
import { useIniciarTreino } from './useIniciarTreino';

type Props = StackScreenProps<TreinoParams, 'FichaTreino'>;

export function FichaTreinoScreen({ navigation, route }: Props) {
  const { treinoId } = route.params;
  const iniciarTreino = useIniciarTreino();
  const treino = useConsulta(() => buscarTreino(treinoId), [treinos], [treinoId]);
  const lista = useConsulta(
    () => listarExerciciosDaFicha(treinoId),
    [treinoExercicios, exercicios],
    [treinoId],
  );
  const catalogo = useConsulta(listarCatalogo, [exercicios]) ?? [];

  const [organizando, setOrganizando] = useState(false);
  // alvo: exercício em edição (null = novo); `aberturas` reinicia os campos a cada abertura
  const [alvo, setAlvo] = useState<ExercicioDaFicha | null>(null);
  const [formAberto, setFormAberto] = useState(false);
  const [aberturas, setAberturas] = useState(0);
  const [renomeando, setRenomeando] = useState(false);
  const [novoNome, setNovoNome] = useState('');

  const total = lista?.length ?? 0;

  function abrirFormulario(item: ExercicioDaFicha | null) {
    setAlvo(item);
    setAberturas((n) => n + 1);
    setFormAberto(true);
  }

  async function gravar(dados: DadosExercicio) {
    await salvarExercicioNaFicha(treinoId, dados, alvo?.id);
    setFormAberto(false);
  }

  function salvar(dados: DadosExercicio) {
    const novaChave = normalizar(dados.nome);
    const mudouNome = alvo && novaChave !== normalizar(alvo.nome);
    // Trocar por um exercício que já existe no catálogo não é renomear: só troca
    if (!alvo || !mudouNome || catalogo.some((c) => c.chave === novaChave)) {
      gravar(dados);
      return;
    }
    Alert.alert(
      'Renomear exercício?',
      `Em todos os treinos: corrige o nome de "${alvo.nome}" e mantém o histórico.\n\nSó neste treino: vira um exercício novo, com histórico separado.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Só neste treino', onPress: () => gravar(dados) },
        {
          text: 'Em todos',
          onPress: async () => {
            await renomearExercicio(alvo.exercicioId, dados.nome);
            await gravar(dados);
          },
        },
      ],
    );
  }

  async function remover() {
    if (alvo) await removerExercicioDaFicha(alvo.id);
    setFormAberto(false);
  }

  async function salvarNome() {
    if (!novoNome.trim()) return;
    await renomearTreino(treinoId, novoNome);
    setRenomeando(false);
  }

  function confirmarExclusao() {
    Alert.alert(
      'Excluir treino?',
      `"${treino?.nome}" sai da sua lista. O histórico de treinos feitos é mantido.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            await excluirTreino(treinoId);
            navigation.goBack();
          },
        },
      ],
    );
  }

  return (
    <Tela
      preta
      rodape={
        <>
          <Botao
            titulo="Adicionar exercício"
            icone="plus"
            variante="secundario"
            onPress={() => abrirFormulario(null)}
          />
          {total > 0 ? (
            <Botao
              titulo="Iniciar treino"
              icone="play"
              onPress={() => iniciarTreino(treinoId)}
            />
          ) : null}
        </>
      }
    >
      <View style={styles.barra}>
        <BotaoIcone
          icone="chevron-left"
          rotulo="Voltar"
          fundo={cores.superficieTreino}
          onPress={() => navigation.goBack()}
        />
        <View style={styles.acoes}>
          <BotaoIcone
            icone="edit-3"
            rotulo="Renomear treino"
            fundo={cores.superficieTreino}
            onPress={() => {
              setNovoNome(treino?.nome ?? '');
              setRenomeando(true);
            }}
          />
          <BotaoIcone
            icone="trash-2"
            rotulo="Excluir treino"
            fundo={cores.superficieTreino}
            cor={cores.perigo}
            onPress={confirmarExclusao}
          />
        </View>
      </View>

      <View style={styles.titulo}>
        <Text style={tipografia.tituloTela} numberOfLines={2}>
          {treino?.nome ?? ''}
        </Text>
        <View style={styles.resumo}>
          <Text style={[tipografia.secundario, styles.flex]}>
            {total === 0
              ? 'Nenhum exercício ainda'
              : `${total} exercício${total === 1 ? '' : 's'} · ~${estimarDuracaoMin(lista ?? [])} min`}
          </Text>
          {total > 1 ? (
            <Pressable accessibilityRole="button" onPress={() => setOrganizando(!organizando)} hitSlop={8}>
              <Text style={styles.organizar}>{organizando ? 'Concluir' : 'Organizar'}</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      {total === 0 && lista ? (
        <Vazio
          icone="list"
          titulo="Ficha vazia"
          texto="Adicione os exercícios na ordem em que você costuma fazer."
        />
      ) : null}

      {lista?.map((item, i) => (
        <Pressable
          key={item.id}
          accessibilityRole="button"
          accessibilityLabel={`Editar ${item.nome}`}
          onPress={() => abrirFormulario(item)}
          style={({ pressed }) => [styles.item, pressed && { opacity: 0.8 }]}
        >
          <Text style={styles.indice}>{i + 1}</Text>
          <View style={styles.flex}>
            <Text style={tipografia.corpoForte}>{item.nome}</Text>
            <Text style={tipografia.secundario}>
              {item.seriesAlvo} × {item.repsAlvo}
              {item.cargaAlvoKg != null ? ` · ${formatarNumero(item.cargaAlvoKg, 2)} kg` : ''}
              {` · desc. ${item.descansoSeriesS} s`}
            </Text>
          </View>
          {organizando ? (
            <View style={styles.setas}>
              <BotaoIcone
                icone="chevron-up"
                rotulo={`Mover ${item.nome} para cima`}
                fundo={cores.controle}
                cor={i === 0 ? cores.textoInativo : cores.texto}
                tamanho={44}
                onPress={() => moverExercicioNaFicha(treinoId, item.id, -1)}
              />
              <BotaoIcone
                icone="chevron-down"
                rotulo={`Mover ${item.nome} para baixo`}
                fundo={cores.controle}
                cor={i === total - 1 ? cores.textoInativo : cores.texto}
                tamanho={44}
                onPress={() => moverExercicioNaFicha(treinoId, item.id, 1)}
              />
            </View>
          ) : (
            <Feather name="chevron-right" size={20} color={cores.textoInativo} />
          )}
        </Pressable>
      ))}

      <FormExercicio
        key={aberturas}
        visivel={formAberto}
        inicial={alvo}
        catalogo={catalogo}
        aoSalvar={salvar}
        aoRemover={remover}
        aoFechar={() => setFormAberto(false)}
      />

      <Folha visivel={renomeando} titulo="Renomear treino" aoFechar={() => setRenomeando(false)}>
        <Campo
          rotulo="Nome"
          value={novoNome}
          onChangeText={setNovoNome}
          autoFocus
          returnKeyType="done"
          onSubmitEditing={salvarNome}
        />
        <Botao titulo="Salvar" onPress={salvarNome} />
      </Folha>
    </Tela>
  );
}

const styles = StyleSheet.create({
  barra: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  acoes: { flexDirection: 'row', gap: 8 },
  titulo: { gap: 4, marginBottom: 4 },
  resumo: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  organizar: { fontFamily: fontes.textoForte, fontSize: 15, color: cores.treino },
  flex: { flex: 1, gap: 2 },
  item: {
    backgroundColor: cores.superficieTreino,
    borderRadius: raios.card - 4,
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  indice: { width: 22, fontFamily: fontes.numero, fontSize: 22, color: cores.textoSecundario },
  setas: { flexDirection: 'row', gap: 6 },
});
