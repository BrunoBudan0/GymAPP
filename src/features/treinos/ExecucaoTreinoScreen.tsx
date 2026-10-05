import { Feather } from '@expo/vector-icons';
import { usePreventRemove } from '@react-navigation/native';
import type { StackScreenProps } from '@react-navigation/stack';
import { useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, Text, Vibration, View } from 'react-native';

import { Anel } from '../../components/Anel';
import { Botao, BotaoIcone } from '../../components/Botao';
import { Tela } from '../../components/Tela';
import { duracao } from '../../lib/datas';
import { formatarNumero } from '../../lib/texto';
import type { RaizParams } from '../../navegacao/tipos';
import { cores, fontes, tipografia } from '../../theme';
import { buscarTreino, listarExerciciosDaFicha, type ExercicioDaFicha } from './repo';
import { finalizarSessao, iniciarSessao } from './sessoes';

type Props = StackScreenProps<RaizParams, 'ExecucaoTreino'>;

type Descanso = { fimEm: number; totalS: number };

// Passo 3: registra a sessão (início, fim, status). Carga e repetições de cada série entram no passo 4.
export function ExecucaoTreinoScreen({ navigation, route }: Props) {
  const { treinoId } = route.params;
  const [nomeTreino, setNomeTreino] = useState('');
  const [lista, setLista] = useState<ExercicioDaFicha[] | null>(null);
  const [sessao, setSessao] = useState<{ id: string; iniciadaEm: number } | null>(null);
  const [indice, setIndice] = useState(0);
  const [serie, setSerie] = useState(1);
  const [descanso, setDescanso] = useState<Descanso | null>(null);
  const [seriesFeitas, setSeriesFeitas] = useState(0);
  const [terminadoEm, setTerminadoEm] = useState<number | null>(null);
  const [agora, setAgora] = useState(Date.now());
  const iniciou = useRef(false);

  // Carrega a ficha e abre a sessão
  useEffect(() => {
    if (iniciou.current) return;
    iniciou.current = true;
    (async () => {
      const [treino, exerciciosDaFicha] = await Promise.all([
        buscarTreino(treinoId),
        listarExerciciosDaFicha(treinoId),
      ]);
      if (!treino || exerciciosDaFicha.length === 0) {
        Alert.alert('Treino vazio', 'Adicione exercícios antes de iniciar.');
        navigation.goBack();
        return;
      }
      setNomeTreino(treino.nome);
      setLista(exerciciosDaFicha);
      setSessao(await iniciarSessao(treinoId));
    })();
  }, [treinoId, navigation]);

  // Relógio: o descanso é calculado pela hora de término, então continua certo
  // mesmo se o app for para segundo plano (o aviso por notificação vem no passo 4)
  useEffect(() => {
    if (terminadoEm) return;
    const timer = setInterval(() => setAgora(Date.now()), 250);
    return () => clearInterval(timer);
  }, [terminadoEm]);

  useEffect(() => {
    if (descanso && agora >= descanso.fimEm) {
      Vibration.vibrate([0, 400, 200, 400]);
      setDescanso(null);
    }
  }, [agora, descanso]);

  // Sair no meio (botão X ou voltar do Android) pede confirmação e cancela a sessão
  usePreventRemove(sessao !== null && terminadoEm === null, ({ data }) => {
    Alert.alert('Sair do treino?', 'Este treino será registrado como cancelado.', [
      { text: 'Continuar treinando', style: 'cancel' },
      {
        text: 'Sair',
        style: 'destructive',
        onPress: async () => {
          if (sessao) await finalizarSessao(sessao.id, 'cancelada');
          navigation.dispatch(data.action);
        },
      },
    ]);
  });

  if (!lista || !sessao) {
    return (
      <Tela preta semAbas rolavel={false} estilo={styles.centro}>
        <Text style={tipografia.secundario}>Preparando treino…</Text>
      </Tela>
    );
  }

  const exercicio = lista[indice];
  // Ao concluir uma série, índice e série já avançam: durante o descanso, `exercicio` é o que vem a seguir
  const ultimoExercicio = indice === lista.length - 1;

  function comecarDescanso(segundos: number) {
    if (segundos > 0) setDescanso({ fimEm: Date.now() + segundos * 1000, totalS: segundos });
  }

  async function terminar() {
    const fim = Date.now();
    setTerminadoEm(fim);
    setDescanso(null);
    await finalizarSessao(sessao!.id, 'concluida');
  }

  function concluirSerie() {
    setSeriesFeitas((n) => n + 1);
    if (serie < exercicio.seriesAlvo) {
      setSerie(serie + 1);
      comecarDescanso(exercicio.descansoSeriesS);
    } else if (!ultimoExercicio) {
      setIndice(indice + 1);
      setSerie(1);
      comecarDescanso(exercicio.descansoAposS);
    } else {
      terminar();
    }
  }

  function pularExercicio() {
    if (ultimoExercicio) {
      terminar();
      return;
    }
    setIndice(indice + 1);
    setSerie(1);
    setDescanso(null);
  }

  const cabecalho = (
    <View style={styles.cabecalho}>
      {terminadoEm ? (
        <View style={styles.espaco} />
      ) : (
        <BotaoIcone
          icone="x"
          rotulo="Sair do treino"
          fundo={cores.superficieTreino}
          onPress={() => navigation.goBack()}
        />
      )}
      <View style={styles.centroCabecalho}>
        <Text style={tipografia.corpoForte}>{nomeTreino}</Text>
        <Text style={styles.relogio}>
          {duracao(((terminadoEm ?? agora) - sessao.iniciadaEm) / 1000)}
        </Text>
      </View>
      <View style={styles.espaco} />
    </View>
  );

  // ---------- Fim ----------
  if (terminadoEm) {
    return (
      <Tela
        preta
        semAbas
        rolavel={false}
        rodape={<Botao titulo="Voltar" onPress={() => navigation.goBack()} altura={64} />}
      >
        {cabecalho}
        <View style={[styles.flex, styles.centro]}>
          <Feather name="check-circle" size={56} color={cores.treino} />
          <Text style={[tipografia.rotulo, { color: cores.treino }]}>TREINO CONCLUÍDO</Text>
          <Text style={styles.tituloFim}>{nomeTreino}</Text>
          <Text style={tipografia.secundario}>
            {duracao((terminadoEm - sessao.iniciadaEm) / 1000)} · {seriesFeitas} série
            {seriesFeitas === 1 ? '' : 's'}
          </Text>
        </View>
      </Tela>
    );
  }

  // ---------- Descanso ----------
  if (descanso) {
    const restante = Math.max(0, (descanso.fimEm - agora) / 1000);
    return (
      <Tela preta semAbas rolavel={false}>
        {cabecalho}
        <View style={[styles.flex, styles.centro, styles.blocoDescanso]}>
          <Text style={[tipografia.rotulo, styles.rotuloDescanso]}>DESCANSO</Text>
          <Anel
            tamanho={290}
            espessura={12}
            progresso={restante / descanso.totalS}
            cor={cores.treino}
            trilho={cores.superficie}
          >
            <Text style={styles.cronometro}>{duracao(Math.ceil(restante))}</Text>
            <Text style={tipografia.secundario}>de {duracao(descanso.totalS)}</Text>
          </Anel>
          <View style={styles.linha}>
            <Botao
              titulo="+15 s"
              variante="secundario"
              estilo={styles.flex}
              onPress={() =>
                setDescanso({ fimEm: descanso.fimEm + 15000, totalS: descanso.totalS + 15 })
              }
            />
            <Botao
              titulo="Pular"
              icone="skip-forward"
              variante="secundario"
              estilo={styles.flex}
              onPress={() => setDescanso(null)}
            />
          </View>
        </View>
        <View style={styles.cardSeguinte}>
          <Text style={[tipografia.rotulo, { color: cores.treino }]}>A SEGUIR</Text>
          <View style={styles.linhaSeguinte}>
            <Text style={[tipografia.tituloCard, styles.flex]}>{exercicio.nome}</Text>
            <Text style={tipografia.secundario}>
              Série {serie}/{exercicio.seriesAlvo}
            </Text>
          </View>
          <Text style={tipografia.secundario}>{alvo(exercicio)}</Text>
        </View>
      </Tela>
    );
  }

  // ---------- Exercício ----------
  return (
    <Tela
      preta
      semAbas
      rodape={
        <>
          <Botao titulo="Concluir série" icone="check" altura={66} onPress={concluirSerie} />
          <Botao
            titulo={ultimoExercicio ? 'Encerrar treino' : 'Pular exercício'}
            variante="fantasma"
            altura={48}
            onPress={pularExercicio}
          />
        </>
      }
    >
      {cabecalho}

      <View style={styles.progresso}>
        {lista.map((item, i) => (
          <View
            key={item.id}
            style={[
              styles.segmento,
              {
                backgroundColor:
                  i < indice ? cores.treino : i === indice ? '#3A4A12' : cores.controle,
              },
            ]}
          />
        ))}
      </View>

      <View style={styles.grupo}>
        <Text style={[tipografia.rotulo, styles.rotuloGrande]}>
          EXERCÍCIO {indice + 1} DE {lista.length}
        </Text>
        <Text style={styles.nomeExercicio}>{exercicio.nome}</Text>
      </View>

      <View style={styles.linha}>
        <View style={styles.caixaAlvo}>
          <Text style={tipografia.rotulo}>CARGA · KG</Text>
          <Text style={styles.numeroAlvo}>
            {exercicio.cargaAlvoKg != null ? formatarNumero(exercicio.cargaAlvoKg, 2) : '—'}
          </Text>
        </View>
        <View style={styles.caixaAlvo}>
          <Text style={tipografia.rotulo}>REPETIÇÕES</Text>
          <Text style={styles.numeroAlvo}>{exercicio.repsAlvo}</Text>
        </View>
      </View>

      <View style={styles.series}>
        {Array.from({ length: exercicio.seriesAlvo }, (_, i) => {
          const numero = i + 1;
          const feita = numero < serie;
          const atual = numero === serie;
          return (
            <View key={numero} style={[styles.serie, feita && styles.serieFeita, atual && styles.serieAtual]}>
              <Text style={[styles.numeroSerie, !feita && !atual && styles.inativo]}>{numero}</Text>
              <Text style={[styles.textoSerie, atual && styles.forte, !feita && !atual && styles.inativo]}>
                {alvo(exercicio)}
              </Text>
              {feita ? <Feather name="check" size={20} color={cores.treino} /> : null}
              {atual ? <Text style={styles.agora}>AGORA</Text> : null}
            </View>
          );
        })}
      </View>
    </Tela>
  );
}

function alvo(ex: ExercicioDaFicha) {
  const carga = ex.cargaAlvoKg != null ? `${formatarNumero(ex.cargaAlvoKg, 2)} kg × ` : '';
  return `${carga}${ex.repsAlvo} reps`;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  centro: { alignItems: 'center', justifyContent: 'center', gap: 10 },
  linha: { flexDirection: 'row', gap: 12, alignSelf: 'stretch' },
  grupo: { gap: 6 },
  espaco: { width: 48, height: 48 },
  cabecalho: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  centroCabecalho: { alignItems: 'center' },
  relogio: { fontFamily: fontes.numeroMedio, fontSize: 18, color: cores.textoSecundario },
  progresso: { flexDirection: 'row', gap: 6 },
  segmento: { flex: 1, height: 5, borderRadius: 3 },
  rotuloGrande: { fontSize: 14 },
  nomeExercicio: { fontFamily: fontes.numero, fontSize: 46, lineHeight: 48, color: cores.texto },
  caixaAlvo: {
    flex: 1,
    backgroundColor: cores.superficieTreino,
    borderRadius: 20,
    padding: 14,
    gap: 6,
  },
  numeroAlvo: { fontFamily: fontes.numero, fontSize: 40, lineHeight: 44, color: cores.texto },
  series: { gap: 8 },
  serie: {
    height: 52,
    borderRadius: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  serieFeita: { backgroundColor: '#0C0C0D' },
  serieAtual: { borderWidth: 1.5, borderColor: cores.treino },
  numeroSerie: { width: 20, fontFamily: fontes.numero, fontSize: 20, color: cores.textoSecundario },
  textoSerie: { flex: 1, fontFamily: fontes.texto, fontSize: 17, color: cores.texto },
  forte: { fontFamily: fontes.textoForte },
  inativo: { color: cores.textoInativo },
  agora: { fontFamily: fontes.textoForte, fontSize: 13, letterSpacing: 1, color: cores.treino },
  blocoDescanso: { gap: 28 },
  rotuloDescanso: { fontSize: 15, letterSpacing: 2 },
  cronometro: { fontFamily: fontes.numero, fontSize: 104, lineHeight: 108, color: cores.texto },
  cardSeguinte: {
    backgroundColor: cores.superficieTreino,
    borderRadius: 20,
    padding: 18,
    gap: 6,
  },
  linhaSeguinte: { flexDirection: 'row', alignItems: 'baseline', gap: 12 },
  tituloFim: { fontFamily: fontes.numero, fontSize: 40, color: cores.texto, textAlign: 'center' },
});
