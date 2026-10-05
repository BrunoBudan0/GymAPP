import { Feather } from '@expo/vector-icons';
import { usePreventRemove } from '@react-navigation/native';
import type { StackScreenProps } from '@react-navigation/stack';
import { useKeepAwake } from 'expo-keep-awake';
import { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, Vibration, View } from 'react-native';

import { Anel } from '../../components/Anel';
import { Botao, BotaoIcone } from '../../components/Botao';
import { Stepper } from '../../components/Stepper';
import { Tela } from '../../components/Tela';
import { seriesRealizadas } from '../../db/schema';
import { useConsulta } from '../../db/useConsulta';
import { duracao, quandoRelativo } from '../../lib/datas';
import { agendarFimDoDescanso, cancelarFimDoDescanso, garantirPermissao } from '../../lib/notificacoes';
import { formatarInteiro, formatarNumero, lerDecimal, lerInteiro } from '../../lib/texto';
import type { RaizParams } from '../../navegacao/tipos';
import { cores, fontes, tipografia } from '../../theme';
import { useConfiguracoes } from '../configuracoes/repo';
import { buscarRecordeCarga } from '../historico/repo';
import { FormSerie } from './FormSerie';
import { posicaoDeRetomada, resumirSeries, sugerirSerie, volume } from './logica';
import { buscarTreino, listarExerciciosDaFicha, type ExercicioDaFicha } from './repo';
import {
  atualizarSerie,
  buscarUltimaExecucao,
  excluirSerie,
  listarSeriesDaSessao,
  registrarSerie,
  type SerieRealizada,
  type UltimaExecucao,
} from './series';
import { encerrarSessao, iniciarOuRetomarSessao } from './sessoes';

type Props = StackScreenProps<RaizParams, 'ExecucaoTreino'>;
type Descanso = { fimEm: number; totalS: number };
type Sessao = { id: string; iniciadaEm: number; retomada: boolean };
type Recorde = { exercicioId: string; nome: string; cargaKg: number; repeticoes: number };

export function ExecucaoTreinoScreen({ navigation, route }: Props) {
  useKeepAwake(); // a tela não apaga durante o treino
  const { treinoId } = route.params;
  const config = useConfiguracoes();

  const [nomeTreino, setNomeTreino] = useState('');
  const [ficha, setFicha] = useState<ExercicioDaFicha[] | null>(null);
  const [sessao, setSessao] = useState<Sessao | null>(null);
  const [ultimas, setUltimas] = useState<Record<string, UltimaExecucao | null>>({});
  // Maior carga histórica por exercício (null = nunca fez com carga: não conta recorde)
  const [recordes, setRecordes] = useState<Record<string, number | null>>({});
  const [novosRecordes, setNovosRecordes] = useState<Recorde[]>([]);
  const [recordeRecente, setRecordeRecente] = useState<Recorde | null>(null);
  const [indice, setIndice] = useState(0);
  const [descanso, setDescanso] = useState<Descanso | null>(null);
  const [fim, setFim] = useState<{ em: number; status: 'concluida' | 'cancelada' } | null>(null);
  const [carga, setCarga] = useState('');
  const [reps, setReps] = useState('');
  const [corrigindo, setCorrigindo] = useState<SerieRealizada | null>(null);
  const [agora, setAgora] = useState(Date.now());
  const salvando = useRef(false);
  const iniciou = useRef(false);

  const series = useConsulta(
    () => (sessao ? listarSeriesDaSessao(sessao.id) : Promise.resolve(null)),
    [seriesRealizadas],
    [sessao?.id],
  );

  // ---------- Abertura: ficha, sessão (nova ou retomada) e histórico ----------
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
      const s = await iniciarOuRetomarSessao(treinoId);
      const [historico, maiores] = await Promise.all([
        Promise.all(exerciciosDaFicha.map((e) => buscarUltimaExecucao(e.exercicioId, s.id))),
        Promise.all(exerciciosDaFicha.map((e) => buscarRecordeCarga(e.exercicioId, s.id))),
      ]);
      setUltimas(Object.fromEntries(exerciciosDaFicha.map((e, i) => [e.exercicioId, historico[i]])));
      setRecordes(Object.fromEntries(exerciciosDaFicha.map((e, i) => [e.exercicioId, maiores[i]])));
      if (s.retomada) {
        setIndice(posicaoDeRetomada(exerciciosDaFicha, await listarSeriesDaSessao(s.id)));
      }
      setNomeTreino(treino.nome);
      setFicha(exerciciosDaFicha);
      setSessao(s);
      garantirPermissao();
    })();
  }, [treinoId, navigation]);

  // ---------- Relógio do descanso ----------
  // Calculado pela hora de término: continua certo com o app em segundo plano,
  // e a notificação agendada avisa se a tela não estiver aberta.
  useEffect(() => {
    if (fim) return;
    const timer = setInterval(() => setAgora(Date.now()), 250);
    return () => clearInterval(timer);
  }, [fim]);

  useEffect(() => {
    if (descanso && agora >= descanso.fimEm) {
      Vibration.vibrate([0, 400, 200, 400]);
      setDescanso(null);
      cancelarFimDoDescanso();
    }
  }, [agora, descanso]);

  // ---------- Posição atual ----------
  const atual = ficha?.[indice];
  const feitasAtual = (series ?? []).filter((s) => s.treinoExercicioId === atual?.id);
  const numeroSerie = feitasAtual.length + 1;
  const ultimoExercicio = !!ficha && indice === ficha.length - 1;

  // Pré-preenche carga e repetições sempre que muda o exercício ou a série
  const chaveSerie = atual && series ? `${atual.id}:${feitasAtual.length}` : null;
  useEffect(() => {
    if (!atual || !series) return;
    const sugestao = sugerirSerie({
      numeroSerie,
      feitasAgora: feitasAtual,
      ultimaVez: ultimas[atual.exercicioId]?.series ?? null,
      cargaAlvoKg: atual.cargaAlvoKg,
      repsAlvo: atual.repsAlvo,
    });
    setCarga(sugestao.cargaKg != null ? formatarNumero(sugestao.cargaKg, 2) : '');
    setReps(String(sugestao.repeticoes));
  }, [chaveSerie]);

  // ---------- Sair no meio: pausar ou finalizar ----------
  usePreventRemove(sessao !== null && fim === null, ({ data }) => {
    Alert.alert('Sair do treino?', 'Pausando, você continua depois pela tela inicial (até 12 h).', [
      { text: 'Continuar treinando', style: 'cancel' },
      {
        text: 'Finalizar',
        onPress: async () => {
          await cancelarFimDoDescanso();
          if (sessao) await encerrarSessao(sessao.id);
          navigation.dispatch(data.action);
        },
      },
      {
        text: 'Pausar',
        onPress: async () => {
          await cancelarFimDoDescanso();
          navigation.dispatch(data.action);
        },
      },
    ]);
  });

  if (!ficha || !sessao || !atual || !series) {
    return (
      <Tela preta semAbas rolavel={false} estilo={styles.centro}>
        <Text style={tipografia.secundario}>Preparando treino…</Text>
      </Tela>
    );
  }

  // ---------- Ações ----------
  function comecarDescanso(segundos: number, proximo: string) {
    if (segundos <= 0) return;
    setDescanso({ fimEm: Date.now() + segundos * 1000, totalS: segundos });
    agendarFimDoDescanso(segundos, proximo);
  }

  function ajustarDescanso(segundos: number) {
    if (!descanso || !atual) return;
    const novo = { fimEm: descanso.fimEm + segundos * 1000, totalS: descanso.totalS + segundos };
    setDescanso(novo);
    agendarFimDoDescanso((novo.fimEm - Date.now()) / 1000, `${atual.nome} · série ${numeroSerie}`);
  }

  function pularDescanso() {
    setDescanso(null);
    cancelarFimDoDescanso();
  }

  async function terminar() {
    setDescanso(null);
    await cancelarFimDoDescanso();
    const status = await encerrarSessao(sessao!.id);
    setFim({ em: Date.now(), status });
  }

  async function concluirSerie() {
    if (salvando.current || !atual || !ficha) return;
    const cargaKg = lerDecimal(carga);
    const repeticoes = lerInteiro(reps);
    if (repeticoes === null || repeticoes < 0 || (cargaKg !== null && cargaKg < 0)) {
      Alert.alert('Confira os valores', 'Use números, como 62,5 kg e 10 repetições.');
      return;
    }
    salvando.current = true;
    try {
      const cargaFinal = cargaKg && cargaKg > 0 ? cargaKg : null;
      await registrarSerie({
        sessaoId: sessao!.id,
        exercicioId: atual.exercicioId,
        treinoExercicioId: atual.id,
        numeroSerie,
        cargaKg: cargaFinal,
        repeticoes,
      });

      // Recorde: carga maior que qualquer outra já registrada neste exercício
      const maior = recordes[atual.exercicioId];
      if (cargaFinal !== null && maior != null && cargaFinal > maior) {
        const recorde = { exercicioId: atual.exercicioId, nome: atual.nome, cargaKg: cargaFinal, repeticoes };
        setRecordes({ ...recordes, [atual.exercicioId]: cargaFinal });
        setNovosRecordes((lista) => [...lista.filter((r) => r.exercicioId !== atual.exercicioId), recorde]);
        setRecordeRecente(recorde);
      } else {
        setRecordeRecente(null);
      }

      if (numeroSerie < atual.seriesAlvo) {
        comecarDescanso(atual.descansoSeriesS, `${atual.nome} · série ${numeroSerie + 1}/${atual.seriesAlvo}`);
      } else if (!ultimoExercicio) {
        const seguinte = ficha[indice + 1];
        setIndice(indice + 1);
        comecarDescanso(atual.descansoAposS, `${seguinte.nome} · série 1/${seguinte.seriesAlvo}`);
      } else {
        await terminar();
      }
    } finally {
      salvando.current = false;
    }
  }

  function pularExercicio() {
    if (ultimoExercicio) {
      Alert.alert('Encerrar treino?', 'As séries já registradas ficam salvas.', [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Encerrar', onPress: terminar },
      ]);
      return;
    }
    setIndice(indice + 1);
    pularDescanso();
  }

  const ultimaVez = ultimas[atual.exercicioId];
  const ultimaSerie = series[series.length - 1];

  const cabecalho = (
    <View style={styles.cabecalho}>
      {fim ? (
        <View style={styles.espaco} />
      ) : (
        <BotaoIcone icone="x" rotulo="Sair do treino" fundo={cores.superficieTreino} onPress={() => navigation.goBack()} />
      )}
      <View style={styles.centroCabecalho}>
        <Text style={tipografia.corpoForte}>{nomeTreino}</Text>
        <Text style={styles.relogio}>{duracao(((fim?.em ?? agora) - sessao.iniciadaEm) / 1000)}</Text>
      </View>
      <View style={styles.espaco} />
    </View>
  );

  const formCorrecao = (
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
  );

  // ---------- Fim ----------
  if (fim) {
    const porExercicio = ficha
      .map((e) => ({ nome: e.nome, series: series.filter((s) => s.treinoExercicioId === e.id) }))
      .filter((e) => e.series.length > 0);
    return (
      <Tela preta semAbas rodape={<Botao titulo="Voltar" onPress={() => navigation.goBack()} altura={64} />}>
        {cabecalho}
        <View style={[styles.centro, styles.blocoFim]}>
          <Feather
            name={fim.status === 'concluida' ? 'check-circle' : 'slash'}
            size={56}
            color={fim.status === 'concluida' ? cores.treino : cores.textoInativo}
          />
          <Text style={[tipografia.rotulo, { color: fim.status === 'concluida' ? cores.treino : cores.textoSecundario }]}>
            {fim.status === 'concluida' ? 'TREINO CONCLUÍDO' : 'NENHUMA SÉRIE REGISTRADA'}
          </Text>
          <Text style={styles.tituloFim}>{nomeTreino}</Text>
          {fim.status === 'cancelada' ? (
            <Text style={[tipografia.secundario, styles.textoCentro]}>Este treino não entra no histórico.</Text>
          ) : null}
        </View>
        {fim.status === 'concluida' ? (
          <>
            <View style={styles.linha}>
              <Estatistica rotulo="DURAÇÃO" valor={duracao((fim.em - sessao.iniciadaEm) / 1000)} />
              <Estatistica rotulo="SÉRIES" valor={String(series.length)} />
              <Estatistica rotulo="VOLUME" valor={`${formatarInteiro(volume(series))} kg`} />
            </View>
            {novosRecordes.map((r) => (
              <View key={r.exercicioId} style={styles.recorde}>
                <Feather name="award" size={24} color={cores.preto} />
                <Text style={[tipografia.corpoForte, styles.textoRecorde, styles.flex]}>
                  Recorde em {r.nome}: {formatarNumero(r.cargaKg, 2)} kg × {r.repeticoes}
                </Text>
              </View>
            ))}
            {porExercicio.map((e) => (
              <View key={e.nome} style={styles.linhaResumo}>
                <Text style={[tipografia.corpoForte, styles.flex]}>{e.nome}</Text>
                <Text style={tipografia.secundario}>{resumirSeries(e.series)}</Text>
              </View>
            ))}
          </>
        ) : null}
      </Tela>
    );
  }

  // ---------- Descanso ----------
  if (descanso) {
    const restante = Math.max(0, (descanso.fimEm - agora) / 1000);
    return (
      <Tela preta semAbas rolavel={false}>
        {cabecalho}
        {recordeRecente ? (
          <View style={styles.recorde}>
            <Feather name="award" size={28} color={cores.preto} />
            <View style={styles.flex}>
              <Text style={[tipografia.rotulo, styles.textoRecorde]}>NOVO RECORDE</Text>
              <Text style={[tipografia.corpoForte, styles.textoRecorde]}>
                {recordeRecente.nome} · {formatarNumero(recordeRecente.cargaKg, 2)} kg × {recordeRecente.repeticoes}
              </Text>
            </View>
          </View>
        ) : null}
        <View style={[styles.flex, styles.centro, styles.blocoDescanso]}>
          <Text style={[tipografia.rotulo, styles.rotuloDescanso]}>DESCANSO</Text>
          <Anel tamanho={280} espessura={12} progresso={restante / descanso.totalS} cor={cores.treino} trilho={cores.superficie}>
            <Text style={styles.cronometro}>{duracao(Math.ceil(restante))}</Text>
            <Text style={tipografia.secundario}>de {duracao(descanso.totalS)}</Text>
          </Anel>
          <View style={styles.linha}>
            <Botao titulo="+15 s" variante="secundario" estilo={styles.flex} onPress={() => ajustarDescanso(15)} />
            <Botao titulo="Pular" icone="skip-forward" variante="secundario" estilo={styles.flex} onPress={pularDescanso} />
          </View>
          {ultimaSerie ? (
            <Pressable accessibilityRole="button" onPress={() => setCorrigindo(ultimaSerie)} hitSlop={8}>
              <Text style={tipografia.secundario}>
                Última série: {resumirSeries([ultimaSerie])} · <Text style={styles.link}>Corrigir</Text>
              </Text>
            </Pressable>
          ) : null}
        </View>
        <View style={styles.cardSeguinte}>
          <Text style={[tipografia.rotulo, { color: cores.treino }]}>A SEGUIR</Text>
          <View style={styles.linhaSeguinte}>
            <Text style={[tipografia.tituloCard, styles.flex]}>{atual.nome}</Text>
            <Text style={tipografia.secundario}>
              Série {numeroSerie}/{atual.seriesAlvo}
            </Text>
          </View>
          <Text style={tipografia.secundario}>
            {carga ? `${carga} kg × ` : ''}
            {reps} reps
          </Text>
        </View>
        {formCorrecao}
      </Tela>
    );
  }

  // ---------- Exercício ----------
  const totalLinhas = Math.max(atual.seriesAlvo, numeroSerie);
  return (
    <Tela
      preta
      semAbas
      rodape={
        <>
          <Botao titulo={numeroSerie > atual.seriesAlvo ? 'Concluir série extra' : 'Concluir série'} icone="check" altura={66} onPress={concluirSerie} />
          <Botao titulo={ultimoExercicio ? 'Encerrar treino' : 'Pular exercício'} variante="fantasma" altura={48} onPress={pularExercicio} />
        </>
      }
    >
      {cabecalho}

      <View style={styles.progresso}>
        {ficha.map((item, i) => (
          <View
            key={item.id}
            style={[
              styles.segmento,
              { backgroundColor: i < indice ? cores.treino : i === indice ? '#3A4A12' : cores.controle },
            ]}
          />
        ))}
      </View>

      <View style={styles.grupo}>
        <Text style={[tipografia.rotulo, styles.rotuloGrande]}>
          EXERCÍCIO {indice + 1} DE {ficha.length} · ALVO {atual.seriesAlvo} × {atual.repsAlvo}
        </Text>
        <Text style={styles.nomeExercicio}>{atual.nome}</Text>
        <View style={styles.ultimaVez}>
          <Feather name="rotate-ccw" size={15} color={cores.textoSecundario} />
          <Text style={tipografia.secundario}>
            {ultimaVez
              ? `Última vez (${quandoRelativo(ultimaVez.data)}): ${resumirSeries(ultimaVez.series)}`
              : 'Primeira vez neste exercício'}
          </Text>
        </View>
      </View>

      <View style={styles.linha}>
        <Stepper rotulo="CARGA · KG" valor={carga} aoMudar={setCarga} passo={config.incrementoCargaKg} decimal zeroVazio />
        <Stepper rotulo="REPETIÇÕES" valor={reps} aoMudar={setReps} passo={1} />
      </View>

      <View style={styles.series}>
        {Array.from({ length: totalLinhas }, (_, i) => {
          const feita = feitasAtual[i];
          const ehAtual = i === feitasAtual.length;
          if (feita) {
            return (
              <Pressable
                key={feita.id}
                accessibilityRole="button"
                accessibilityLabel={`Corrigir série ${i + 1}`}
                onPress={() => setCorrigindo(feita)}
                style={[styles.serie, styles.serieFeita]}
              >
                <Text style={styles.numeroSerie}>{i + 1}</Text>
                <Text style={styles.textoSerie}>{resumirSeries([feita])}</Text>
                <Feather name="check" size={20} color={cores.treino} />
              </Pressable>
            );
          }
          return (
            <View key={`pendente-${i}`} style={[styles.serie, ehAtual && styles.serieAtual]}>
              <Text style={[styles.numeroSerie, !ehAtual && styles.inativo]}>{i + 1}</Text>
              <Text style={[styles.textoSerie, ehAtual ? styles.forte : styles.inativo]}>
                {ehAtual ? 'Ajuste carga e repetições acima' : atual.repsAlvo + ' reps'}
              </Text>
              {ehAtual ? <Text style={styles.agora}>{i + 1 > atual.seriesAlvo ? 'EXTRA' : 'AGORA'}</Text> : null}
            </View>
          );
        })}
      </View>
      {formCorrecao}
    </Tela>
  );
}

function Estatistica({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <View style={styles.estatistica}>
      <Text style={tipografia.rotulo}>{rotulo}</Text>
      <Text style={styles.valorEstatistica}>{valor}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  centro: { alignItems: 'center', justifyContent: 'center', gap: 10 },
  textoCentro: { textAlign: 'center' },
  linha: { flexDirection: 'row', gap: 12, alignSelf: 'stretch' },
  grupo: { gap: 6 },
  espaco: { width: 48, height: 48 },
  cabecalho: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  centroCabecalho: { alignItems: 'center' },
  relogio: { fontFamily: fontes.numeroMedio, fontSize: 18, color: cores.textoSecundario },
  progresso: { flexDirection: 'row', gap: 6 },
  segmento: { flex: 1, height: 5, borderRadius: 3 },
  rotuloGrande: { fontSize: 13 },
  nomeExercicio: { fontFamily: fontes.numero, fontSize: 44, lineHeight: 46, color: cores.texto },
  ultimaVez: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  series: { gap: 8 },
  serie: { minHeight: 52, borderRadius: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 14 },
  serieFeita: { backgroundColor: '#0C0C0D' },
  serieAtual: { borderWidth: 1.5, borderColor: cores.treino },
  numeroSerie: { width: 20, fontFamily: fontes.numero, fontSize: 20, color: cores.textoSecundario },
  textoSerie: { flex: 1, fontFamily: fontes.texto, fontSize: 17, color: cores.texto },
  forte: { fontFamily: fontes.textoForte, fontSize: 15, color: cores.textoSecundario },
  inativo: { color: cores.textoInativo },
  agora: { fontFamily: fontes.textoForte, fontSize: 13, letterSpacing: 1, color: cores.treino },
  blocoDescanso: { gap: 24 },
  rotuloDescanso: { fontSize: 15, letterSpacing: 2 },
  cronometro: { fontFamily: fontes.numero, fontSize: 100, lineHeight: 104, color: cores.texto },
  link: { fontFamily: fontes.textoForte, color: cores.treino },
  cardSeguinte: { backgroundColor: cores.superficieTreino, borderRadius: 20, padding: 18, gap: 6 },
  linhaSeguinte: { flexDirection: 'row', alignItems: 'baseline', gap: 12 },
  recorde: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: cores.treino,
    borderRadius: 18,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  textoRecorde: { color: cores.preto },
  blocoFim: { paddingVertical: 24 },
  tituloFim: { fontFamily: fontes.numero, fontSize: 40, color: cores.texto, textAlign: 'center' },
  estatistica: { flex: 1, backgroundColor: cores.superficieTreino, borderRadius: 18, padding: 14, gap: 4 },
  valorEstatistica: { fontFamily: fontes.numero, fontSize: 28, color: cores.texto },
  linhaResumo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: cores.divisor,
  },
});
