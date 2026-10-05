import type { StackScreenProps } from '@react-navigation/stack';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BotaoIcone } from '../../components/Botao';
import { GraficoLinha } from '../../components/GraficoLinha';
import { Pilulas } from '../../components/Pilulas';
import { Tela } from '../../components/Tela';
import { exercicios, seriesRealizadas, sessoes } from '../../db/schema';
import { useConsulta } from '../../db/useConsulta';
import { dataCurta, quandoRelativo } from '../../lib/datas';
import { formatarInteiro, formatarNumero } from '../../lib/texto';
import type { TreinoParams } from '../../navegacao/tipos';
import { cores, fontes, tipografia } from '../../theme';
import { resumirSeries } from '../treinos/logica';
import type { SessaoDoExercicio } from './logica';
import { buscarEvolucaoExercicio } from './repo';

type Props = StackScreenProps<TreinoParams, 'DetalheExercicio'>;
type Metrica = 'carga' | 'umRm' | 'volume';

const METRICAS: Record<Metrica, { rotulo: string; titulo: string; valor: (s: SessaoDoExercicio) => number | null; formatar: (n: number) => string }> = {
  carga: { rotulo: 'Carga', titulo: 'CARGA MÁXIMA POR TREINO', valor: (s) => s.cargaMax, formatar: (n) => `${formatarNumero(n, 1)}` },
  umRm: { rotulo: '1RM estimado', titulo: '1RM ESTIMADO POR TREINO', valor: (s) => s.umRm, formatar: (n) => `${formatarNumero(n, 1)}` },
  volume: { rotulo: 'Volume', titulo: 'VOLUME POR TREINO (KG)', valor: (s) => (s.volume > 0 ? s.volume : null), formatar: (n) => formatarInteiro(n) },
};

export function DetalheExercicioScreen({ navigation, route }: Props) {
  const { exercicioId } = route.params;
  const dados = useConsulta(() => buscarEvolucaoExercicio(exercicioId), [seriesRealizadas, sessoes, exercicios], [exercicioId]);
  const [metrica, setMetrica] = useState<Metrica>('carga');

  const atual = METRICAS[metrica];
  const pontos = (dados?.sessoes ?? [])
    .map((s) => ({ valor: atual.valor(s), data: s.data }))
    .filter((p): p is { valor: number; data: number } => p.valor !== null)
    .map((p) => ({ y: p.valor, rotulo: dataCurta(p.data) }));
  const r = dados?.recordes;

  return (
    <Tela preta>
      <View style={styles.barra}>
        <BotaoIcone icone="chevron-left" rotulo="Voltar" fundo={cores.superficieTreino} onPress={() => navigation.goBack()} />
      </View>
      <Text style={tipografia.tituloTela}>{dados?.exercicio?.nome ?? ''}</Text>

      <View style={styles.linha}>
        <Recorde
          rotulo="MAIOR CARGA"
          valor={r?.cargaMax ? `${formatarNumero(r.cargaMax.cargaKg, 2)} kg` : '—'}
          detalhe={r?.cargaMax ? `× ${r.cargaMax.repeticoes} · ${quandoRelativo(r.cargaMax.data)}` : ''}
        />
        <Recorde
          rotulo="1RM ESTIMADO"
          valor={r?.umRm ? `${formatarNumero(r.umRm.valor, 1)} kg` : '—'}
          detalhe={r?.umRm ? quandoRelativo(r.umRm.data) : ''}
        />
      </View>

      <View style={styles.card}>
        <Text style={tipografia.rotulo}>{atual.titulo}</Text>
        {pontos.length >= 2 ? (
          <GraficoLinha
            pontos={pontos}
            cor={cores.treino}
            formatar={atual.formatar}
            descricao={`${atual.rotulo}: de ${atual.formatar(pontos[0].y)} para ${atual.formatar(pontos[pontos.length - 1].y)} em ${pontos.length} treinos`}
          />
        ) : (
          <Text style={[tipografia.secundario, styles.aviso]}>
            {pontos.length === 1
              ? 'Faça mais um treino com este exercício para ver a evolução.'
              : 'Sem dados de carga para este exercício.'}
          </Text>
        )}
        <Pilulas<Metrica>
          opcoes={(Object.keys(METRICAS) as Metrica[]).map((m) => ({ valor: m, rotulo: METRICAS[m].rotulo }))}
          selecionado={metrica}
          aoEscolher={setMetrica}
        />
      </View>

      <Text style={[tipografia.rotulo, styles.secao]}>TREINOS</Text>
      {[...(dados?.sessoes ?? [])].reverse().map((s) => (
        <Pressable
          key={s.sessaoId}
          accessibilityRole="button"
          onPress={() => navigation.navigate('DetalheSessao', { sessaoId: s.sessaoId })}
          style={({ pressed }) => [styles.sessao, pressed && { opacity: 0.8 }]}
        >
          <Text style={styles.data}>{dataCurta(s.data)}</Text>
          <Text style={[tipografia.corpo, styles.flex]}>{resumirSeries(s.series)}</Text>
        </Pressable>
      ))}
    </Tela>
  );
}

function Recorde({ rotulo, valor, detalhe }: { rotulo: string; valor: string; detalhe: string }) {
  return (
    <View style={styles.recorde}>
      <Text style={tipografia.rotulo}>{rotulo}</Text>
      <Text style={styles.valorRecorde}>{valor}</Text>
      {detalhe ? <Text style={tipografia.secundario}>{detalhe}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  barra: { flexDirection: 'row' },
  linha: { flexDirection: 'row', gap: 12 },
  flex: { flex: 1 },
  recorde: { flex: 1, backgroundColor: cores.superficieTreino, borderRadius: 20, padding: 16, gap: 4 },
  valorRecorde: { fontFamily: fontes.numero, fontSize: 32, lineHeight: 34, color: cores.treino },
  card: { backgroundColor: cores.superficieTreino, borderRadius: 20, padding: 16, gap: 14 },
  aviso: { paddingVertical: 24, textAlign: 'center' },
  secao: { marginTop: 8 },
  sessao: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderBottomWidth: 1,
    borderBottomColor: cores.divisor,
  },
  data: { width: 48, fontFamily: fontes.numeroMedio, fontSize: 18, color: cores.textoSecundario },
});
