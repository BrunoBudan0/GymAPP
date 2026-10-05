import { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Anel } from '../../components/Anel';
import { Botao, BotaoIcone } from '../../components/Botao';
import { Campo, Folha } from '../../components/Folha';
import { Pilulas } from '../../components/Pilulas';
import { Tela } from '../../components/Tela';
import { hidratacaoRegistros } from '../../db/schema';
import { useConsulta } from '../../db/useConsulta';
import { INICIAIS_SEMANA, dataCurta, deslocarDias, diaLocal, hora, useDiaAtual } from '../../lib/datas';
import { formatarVolume, lerInteiro } from '../../lib/texto';
import { cores, fontes, raios, tipografia } from '../../theme';
import { salvarConfiguracoes, useConfiguracoes } from '../configuracoes/repo';
import { desfazerRegistroAgua, listarRegistrosAgua, registrarAgua, totaisAguaPorDia } from './repo';

const ALTURA_GRAFICO = 84;

export function HidratacaoScreen() {
  const dia = useDiaAtual();
  const config = useConfiguracoes();
  const meta = Math.max(config.metaAguaMl, 1);

  const [periodo, setPeriodo] = useState<7 | 30>(7);
  const ultimos = useMemo(
    () => Array.from({ length: periodo }, (_, i) => deslocarDias(new Date(), i - (periodo - 1))),
    [dia, periodo],
  );
  const chaves = ultimos.map((d) => diaLocal(d));
  const totais = useConsulta(() => totaisAguaPorDia(chaves), [hidratacaoRegistros], [dia, periodo]);
  const registros = useConsulta(() => listarRegistrosAgua(dia), [hidratacaoRegistros], [dia]);
  const hoje = totais?.[dia] ?? 0;

  // Média e meta só dos dias já fechados (hoje ainda está em andamento)
  const fechados = chaves.slice(0, -1).map((c) => totais?.[c] ?? 0);
  const media = fechados.reduce((a, b) => a + b, 0) / Math.max(fechados.length, 1);
  const diasNaMeta = fechados.filter((t) => t >= meta).length;

  const [configurando, setConfigurando] = useState(false);
  const [campos, setCampos] = useState({ meta: '', copo: '', garrafa: '' });

  function abrirConfiguracao() {
    setCampos({
      meta: String(config.metaAguaMl),
      copo: String(config.copoMl),
      garrafa: String(config.garrafaMl),
    });
    setConfigurando(true);
  }

  async function salvar() {
    const metaAguaMl = lerInteiro(campos.meta);
    const copoMl = lerInteiro(campos.copo);
    const garrafaMl = lerInteiro(campos.garrafa);
    if (!metaAguaMl || !copoMl || !garrafaMl || metaAguaMl <= 0 || copoMl <= 0 || garrafaMl <= 0) {
      Alert.alert('Confira os valores', 'Use números maiores que zero, em ml.');
      return;
    }
    await salvarConfiguracoes({ metaAguaMl, copoMl, garrafaMl });
    setConfigurando(false);
  }

  return (
    <Tela>
      <View style={styles.cabecalho}>
        <Text style={tipografia.tituloTela}>Hidratação</Text>
        <BotaoIcone icone="sliders" rotulo="Configurar meta e recipientes" onPress={abrirConfiguracao} />
      </View>

      <View style={styles.anel}>
        <Anel
          tamanho={224}
          espessura={16}
          progresso={hoje / meta}
          cor={cores.agua}
          trilho={cores.aguaTrilho}
        >
          <Text style={styles.litros}>{(hoje / 1000).toFixed(2).replace('.', ',')}</Text>
          <Text style={tipografia.secundario}>
            de {formatarVolume(config.metaAguaMl)} · {Math.round((hoje / meta) * 100)}%
          </Text>
        </Anel>
      </View>

      <View style={styles.linha}>
        <BotaoAgua quantidade={config.copoMl} rotulo="Copo" />
        <BotaoAgua quantidade={config.garrafaMl} rotulo="Garrafa" />
      </View>

      <View style={styles.card}>
        <View style={styles.cabecalho}>
          <Text style={tipografia.rotulo}>ÚLTIMOS {periodo} DIAS</Text>
          <Pilulas<7 | 30>
            opcoes={[
              { valor: 7, rotulo: '7 d' },
              { valor: 30, rotulo: '30 d' },
            ]}
            selecionado={periodo}
            aoEscolher={setPeriodo}
            cor={cores.agua}
          />
        </View>
        <View style={[styles.grafico, { gap: periodo === 7 ? 10 : 3 }]}>
          <View style={styles.linhaMeta} />
          {ultimos.map((d, i) => {
            const total = totais?.[chaves[i]] ?? 0;
            const proporcao = Math.min(total / meta, 1);
            return (
              <View key={chaves[i]} style={styles.colunaGrafico}>
                <View
                  style={[
                    styles.barra,
                    {
                      height: total > 0 ? Math.max(4, proporcao * ALTURA_GRAFICO) : 4,
                      backgroundColor:
                        total === 0 ? cores.controle : total >= meta ? cores.agua : cores.aguaAbaixoDaMeta,
                    },
                  ]}
                />
              </View>
            );
          })}
        </View>
        {periodo === 7 ? (
          <View style={styles.iniciais}>
            {ultimos.map((d, i) => (
              <Text key={chaves[i]} style={[styles.inicial, i === 6 && styles.inicialHoje]}>
                {INICIAIS_SEMANA[d.getDay()]}
              </Text>
            ))}
          </View>
        ) : (
          <View style={styles.cabecalho}>
            <Text style={styles.inicial}>{dataCurta(ultimos[0].getTime())}</Text>
            <Text style={[styles.inicial, styles.inicialHoje]}>hoje</Text>
          </View>
        )}
        <Text style={tipografia.secundario}>
          Média de {formatarVolume(Math.round(media))} por dia · meta batida em {diasNaMeta} de{' '}
          {fechados.length} dias
        </Text>
      </View>

      <View>
        <Text style={[tipografia.rotulo, styles.tituloLista]}>HOJE</Text>
        {registros?.length === 0 ? (
          <Text style={tipografia.secundario}>Nenhum registro ainda.</Text>
        ) : null}
        {registros?.map((r, i) => (
          <View key={r.id} style={[styles.registro, i < registros.length - 1 && styles.divisor]}>
            <Text style={[tipografia.secundario, styles.hora]}>{hora(r.registradoEm)}</Text>
            <Text style={[tipografia.corpo, styles.flex]}>+ {formatarVolume(r.quantidadeMl)}</Text>
            <BotaoIcone
              icone="rotate-ccw"
              rotulo={`Desfazer registro das ${hora(r.registradoEm)}`}
              fundo="transparent"
              cor={cores.textoSecundario}
              tamanho={44}
              onPress={() => desfazerRegistroAgua(r.id)}
            />
          </View>
        ))}
      </View>

      <Folha visivel={configurando} titulo="Hidratação" aoFechar={() => setConfigurando(false)}>
        <Campo
          rotulo="Meta diária"
          keyboardType="number-pad"
          sufixo="ml"
          value={campos.meta}
          onChangeText={(meta) => setCampos({ ...campos, meta })}
        />
        <View style={styles.linha}>
          <View style={styles.flex}>
            <Campo
              rotulo="Copo"
              keyboardType="number-pad"
              sufixo="ml"
              value={campos.copo}
              onChangeText={(copo) => setCampos({ ...campos, copo })}
            />
          </View>
          <View style={styles.flex}>
            <Campo
              rotulo="Garrafa"
              keyboardType="number-pad"
              sufixo="ml"
              value={campos.garrafa}
              onChangeText={(garrafa) => setCampos({ ...campos, garrafa })}
            />
          </View>
        </View>
        <Botao titulo="Salvar" cor={cores.agua} onPress={salvar} />
      </Folha>
    </Tela>
  );
}

function BotaoAgua({ quantidade, rotulo }: { quantidade: number; rotulo: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Registrar ${rotulo.toLowerCase()}, ${formatarVolume(quantidade)}`}
      onPress={() => registrarAgua(quantidade)}
      style={({ pressed }) => [styles.botaoAgua, pressed && { opacity: 0.75 }]}
    >
      <Text style={styles.quantidade}>+ {formatarVolume(quantidade)}</Text>
      <Text style={styles.rotuloBotao}>{rotulo}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  cabecalho: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  anel: { alignItems: 'center', paddingVertical: 4 },
  litros: { fontFamily: fontes.numero, fontSize: 64, lineHeight: 66, color: cores.texto },
  linha: { flexDirection: 'row', gap: 12 },
  botaoAgua: {
    flex: 1,
    height: 72,
    borderRadius: 18,
    backgroundColor: cores.aguaSuave,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  quantidade: { fontFamily: fontes.textoForte, fontSize: 20, color: cores.texto },
  rotuloBotao: { fontFamily: fontes.texto, fontSize: 13, color: cores.aguaTexto },
  card: { backgroundColor: cores.superficie, borderRadius: raios.card - 4, padding: 18, gap: 12 },
  grafico: { height: ALTURA_GRAFICO, flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  linhaMeta: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: cores.borda,
  },
  colunaGrafico: { flex: 1, justifyContent: 'flex-end' },
  barra: { borderTopLeftRadius: 6, borderTopRightRadius: 6, borderBottomLeftRadius: 2, borderBottomRightRadius: 2 },
  iniciais: { flexDirection: 'row', gap: 10 },
  inicial: { flex: 1, textAlign: 'center', fontFamily: fontes.texto, fontSize: 12, color: cores.textoSecundario },
  inicialHoje: { fontFamily: fontes.textoForte, color: cores.texto },
  tituloLista: { marginBottom: 4 },
  registro: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12 },
  divisor: { borderBottomWidth: 1, borderBottomColor: cores.divisor },
  hora: { width: 48 },
});
