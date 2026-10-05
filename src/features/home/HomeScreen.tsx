import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Anel } from '../../components/Anel';
import { Botao, BotaoIcone } from '../../components/Botao';
import { Tela } from '../../components/Tela';
import {
  hidratacaoRegistros,
  refeicoes,
  sessoes,
  treinoExercicios,
  treinos,
} from '../../db/schema';
import { useConsulta } from '../../db/useConsulta';
import {
  INICIAIS_SEMANA,
  dataPorExtenso,
  deslocarDias,
  diaLocal,
  hora,
  inicioDaSemana,
  useDiaAtual,
} from '../../lib/datas';
import { formatarNumero, formatarVolume } from '../../lib/texto';
import { cores, fontes, raios, tipografia } from '../../theme';
import { listarRefeicoes } from '../alimentacao/repo';
import { useConfiguracoes } from '../configuracoes/repo';
import { registrarAgua, totaisAguaPorDia } from '../hidratacao/repo';
import { buscarProximoTreino, buscarResumoSemana, buscarSessaoAberta } from '../treinos/sessoes';
import { useIniciarTreino } from '../treinos/useIniciarTreino';

export function HomeScreen() {
  const navigation = useNavigation();
  const iniciarTreino = useIniciarTreino();
  const dia = useDiaAtual();
  const config = useConfiguracoes();

  const proximo = useConsulta(buscarProximoTreino, [treinos, treinoExercicios, sessoes]);
  const emAndamento = useConsulta(buscarSessaoAberta, [sessoes, treinos]);
  const semana = useConsulta(
    () => buscarResumoSemana(config.metaTreinosSemana),
    [sessoes],
    [config.metaTreinosSemana, dia],
  );
  const totaisAgua = useConsulta(() => totaisAguaPorDia([dia]), [hidratacaoRegistros], [dia]);
  const refeicoesHoje = useConsulta(() => listarRefeicoes(dia), [refeicoes], [dia]);

  const aguaHoje = totaisAgua?.[dia] ?? 0;
  const ultimaRefeicao = refeicoesHoje?.[refeicoesHoje.length - 1];

  const irParaTreinos = () =>
    navigation.navigate('Abas', { screen: 'Treino', params: { screen: 'ListaTreinos' } });

  return (
    <Tela>
      <View style={styles.cabecalho}>
        <Text style={tipografia.secundario}>{dataPorExtenso()}</Text>
        <Text style={tipografia.tituloTela}>
          {config.nomeUsuario ? `Olá, ${config.nomeUsuario}` : 'Olá!'}
        </Text>
      </View>

      {/* Treino pausado tem prioridade sobre o próximo do rodízio */}
      {emAndamento?.treinoId ? (
        <View style={[styles.card, styles.cardAndamento]}>
          <Text style={[tipografia.rotulo, { color: cores.treino }]}>TREINO EM ANDAMENTO</Text>
          <View style={styles.grupo}>
            <Text style={[tipografia.tituloCard, styles.tituloGrande]}>{emAndamento.nomeTreino}</Text>
            <Text style={tipografia.secundario}>Começou às {hora(emAndamento.iniciadaEm)}</Text>
          </View>
          <Botao
            titulo="Continuar treino"
            icone="play"
            onPress={() => navigation.navigate('ExecucaoTreino', { treinoId: emAndamento.treinoId! })}
          />
        </View>
      ) : null}

      {/* Próximo treino */}
      <View style={[styles.card, emAndamento?.treinoId ? styles.oculto : null]}>
        <Text style={[tipografia.rotulo, { color: cores.treino }]}>PRÓXIMO TREINO</Text>
        {proximo === undefined ? null : proximo === null ? (
          <>
            <Text style={tipografia.secundario}>Você ainda não tem treinos cadastrados.</Text>
            <Botao titulo="Criar treino" icone="plus" onPress={irParaTreinos} />
          </>
        ) : (
          <>
            <View style={styles.grupo}>
              <Text style={[tipografia.tituloCard, styles.tituloGrande]}>{proximo.nome}</Text>
              <Text style={tipografia.secundario}>
                {proximo.totalExercicios === 0
                  ? 'Nenhum exercício ainda'
                  : `${proximo.totalExercicios} exercício${proximo.totalExercicios === 1 ? '' : 's'} · ~${proximo.duracaoEstimadaMin} min`}
              </Text>
            </View>
            {proximo.totalExercicios === 0 ? (
              <Botao
                titulo="Adicionar exercícios"
                icone="plus"
                variante="secundario"
                onPress={() =>
                  navigation.navigate('Abas', {
                    screen: 'Treino',
                    params: { screen: 'FichaTreino', params: { treinoId: proximo.id }, initial: false },
                  })
                }
              />
            ) : (
              <Botao
                titulo="Iniciar treino"
                icone="play"
                onPress={() => iniciarTreino(proximo.id)}
              />
            )}
          </>
        )}
      </View>

      <View style={styles.linha}>
        {/* Água */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Abrir hidratação"
          onPress={() => navigation.navigate('Abas', { screen: 'Hidratacao' })}
          style={[styles.card, styles.metade, styles.centralizado]}
        >
          <Text style={[tipografia.rotulo, styles.esquerda, { color: cores.agua }]}>ÁGUA</Text>
          <Anel
            tamanho={112}
            espessura={10}
            progresso={aguaHoje / Math.max(config.metaAguaMl, 1)}
            cor={cores.agua}
            trilho={cores.aguaTrilho}
          >
            <Text style={styles.numeroMedio}>{formatarNumero(aguaHoje / 1000, 2)} L</Text>
            <Text style={styles.legenda}>de {formatarVolume(config.metaAguaMl)}</Text>
          </Anel>
          <Pressable
            accessibilityRole="button"
            onPress={() => registrarAgua(config.copoMl)}
            style={({ pressed }) => [styles.botaoAgua, pressed && { opacity: 0.75 }]}
          >
            <Text style={styles.textoBotaoAgua}>+ {config.copoMl} ml</Text>
          </Pressable>
        </Pressable>

        {/* Semana (toque abre o histórico) */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Abrir histórico de treinos"
          onPress={() =>
            navigation.navigate('Abas', { screen: 'Treino', params: { screen: 'Historico', initial: false } })
          }
          style={[styles.card, styles.metade]}
        >
          <Text style={tipografia.rotulo}>SEMANA</Text>
          <View style={styles.numeroLinha}>
            <Text style={styles.numeroGrande}>{semana?.total ?? 0}</Text>
            <Text style={tipografia.secundario}>de {config.metaTreinosSemana} treinos</Text>
          </View>
          <View style={styles.sequencia}>
            <Feather name="zap" size={16} color={cores.alimentacao} />
            <Text style={styles.textoSequencia}>
              {semana?.sequenciaSemanas
                ? `${semana.sequenciaSemanas} semana${semana.sequenciaSemanas === 1 ? '' : 's'} na meta`
                : 'Bata a meta da semana'}
            </Text>
          </View>
          <DiasDaSemana diasTreinados={semana?.diasTreinados ?? []} hoje={dia} />
        </Pressable>
      </View>

      {/* Alimentação */}
      <View style={[styles.card, styles.linhaRefeicao]}>
        <View style={styles.iconeRefeicao}>
          <Feather name="coffee" size={22} color={cores.alimentacao} />
        </View>
        <View style={styles.flex}>
          <Text style={tipografia.corpoForte}>
            {refeicoesHoje?.length
              ? `${refeicoesHoje.length} refeiç${refeicoesHoje.length === 1 ? 'ão' : 'ões'} hoje`
              : 'Nenhuma refeição hoje'}
          </Text>
          {ultimaRefeicao ? (
            <Text style={tipografia.secundario}>
              Última: {ultimaRefeicao.nome}, {hora(ultimaRefeicao.registradoEm)}
            </Text>
          ) : null}
        </View>
        <BotaoIcone
          icone="plus"
          rotulo="Registrar refeição"
          fundo={cores.elevada}
          onPress={() =>
            navigation.navigate('Abas', {
              screen: 'Alimentacao',
              params: { novaRefeicao: Date.now() },
            })
          }
        />
      </View>
    </Tela>
  );
}

function DiasDaSemana({ diasTreinados, hoje }: { diasTreinados: string[]; hoje: string }) {
  const segunda = inicioDaSemana();
  return (
    <View style={styles.dias}>
      {Array.from({ length: 7 }, (_, i) => {
        const data = deslocarDias(segunda, i);
        const chave = diaLocal(data);
        const treinou = diasTreinados.includes(chave);
        const ehHoje = chave === hoje;
        const futuro = chave > hoje;
        return (
          <View key={chave} style={styles.dia}>
            <View
              style={[
                styles.bolinha,
                treinou
                  ? { backgroundColor: cores.treino }
                  : ehHoje
                    ? styles.bolinhaHoje
                    : { backgroundColor: futuro ? cores.controle : cores.borda },
              ]}
            />
            <Text style={[styles.inicial, ehHoje && styles.inicialHoje]}>
              {INICIAIS_SEMANA[data.getDay()]}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  cabecalho: { gap: 2, marginBottom: 6 },
  card: {
    backgroundColor: cores.superficie,
    borderRadius: raios.card,
    padding: 18,
    gap: 12,
  },
  cardAndamento: { borderWidth: 1.5, borderColor: cores.treino },
  oculto: { display: 'none' },
  grupo: { gap: 4 },
  tituloGrande: { fontSize: 34, lineHeight: 36 },
  linha: { flexDirection: 'row', gap: 14 },
  metade: { flex: 1 },
  centralizado: { alignItems: 'center' },
  esquerda: { alignSelf: 'flex-start' },
  numeroMedio: { fontFamily: fontes.numero, fontSize: 26, color: cores.texto },
  legenda: { fontFamily: fontes.texto, fontSize: 13, color: cores.textoSecundario },
  botaoAgua: {
    alignSelf: 'stretch',
    height: 48,
    borderRadius: 14,
    backgroundColor: cores.aguaSuave,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoBotaoAgua: { fontFamily: fontes.textoForte, fontSize: 16, color: cores.aguaTexto },
  numeroLinha: { flexDirection: 'row', alignItems: 'baseline', gap: 6, flexWrap: 'wrap' },
  numeroGrande: { fontFamily: fontes.numero, fontSize: 52, lineHeight: 54, color: cores.texto },
  sequencia: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  textoSequencia: { flex: 1, fontFamily: fontes.textoForte, fontSize: 14, color: cores.alimentacao },
  dias: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 'auto' },
  dia: { alignItems: 'center', gap: 4 },
  bolinha: { width: 16, height: 16, borderRadius: 8 },
  bolinhaHoje: { borderWidth: 2, borderColor: cores.treino },
  inicial: { fontFamily: fontes.texto, fontSize: 11, color: cores.textoSecundario },
  inicialHoje: { fontFamily: fontes.textoForte, color: cores.texto },
  linhaRefeicao: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 },
  iconeRefeicao: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: cores.alimentacaoSuave,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1, gap: 2 },
});
