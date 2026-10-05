import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Switch, Text, View } from 'react-native';

import { Botao, BotaoIcone } from '../../components/Botao';
import { Campo } from '../../components/Folha';
import { Pilulas } from '../../components/Pilulas';
import { Tela } from '../../components/Tela';
import { fixarWidget, type NomeWidget } from '../../integracoes/widgets';
import { garantirPermissao } from '../../lib/notificacoes';
import { temRecursosNativos } from '../../lib/plataforma';
import { formatarNumero } from '../../lib/texto';
import { cores, fontes, raios, tipografia } from '../../theme';
import { salvarConfiguracoes, useConfiguracoes } from '../configuracoes/repo';
import { escolherBackup, exportarBackup, restaurarBackup } from './backup';

const INCREMENTOS = [1, 2, 2.5, 5];

export function PerfilScreen() {
  const config = useConfiguracoes();
  const [nome, setNome] = useState(config.nomeUsuario);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => setNome(config.nomeUsuario), [config.nomeUsuario]);

  const meta = config.metaTreinosSemana;
  const mudarMeta = (delta: number) =>
    salvarConfiguracoes({ metaTreinosSemana: Math.min(7, Math.max(1, meta + delta)) });

  async function alternarLembretes(ligar: boolean) {
    if (ligar && !(await garantirPermissao())) {
      Alert.alert(
        'Notificações bloqueadas',
        'Permita as notificações do GymApp nas configurações do Android para receber os lembretes.',
      );
      return;
    }
    await salvarConfiguracoes({ lembreteAguaAtivo: ligar });
  }

  async function fixar(nome: NomeWidget) {
    const pediu = await fixarWidget(nome).catch(() => false);
    if (!pediu) {
      Alert.alert(
        'Adicione pela tela inicial',
        'Segure num espaço vazio da tela inicial, toque em Widgets e procure por GymApp.',
      );
    }
  }

  async function exportar() {
    setOcupado(true);
    try {
      await exportarBackup();
    } catch (erro) {
      Alert.alert('Não foi possível exportar', String((erro as Error).message ?? erro));
    } finally {
      setOcupado(false);
    }
  }

  async function restaurar() {
    try {
      const backup = await escolherBackup();
      if (!backup) return;
      const data = new Date(backup.exportadoEm).toLocaleDateString('pt-BR');
      Alert.alert(
        'Substituir todos os dados?',
        `Tudo o que está no app agora será trocado pelo backup de ${data}. Isso não pode ser desfeito.`,
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Substituir',
            style: 'destructive',
            onPress: () => {
              try {
                restaurarBackup(backup);
                Alert.alert('Backup restaurado', 'Seus dados foram recuperados.');
              } catch (erro) {
                Alert.alert('Falha ao restaurar', `Nada foi alterado. ${(erro as Error).message}`);
              }
            },
          },
        ],
      );
    } catch (erro) {
      Alert.alert('Arquivo inválido', (erro as Error).message);
    }
  }

  return (
    <Tela>
      <Text style={tipografia.tituloTela}>Perfil</Text>

      <View style={styles.card}>
        <Campo
          rotulo="Seu nome"
          placeholder="Como o app deve te chamar"
          value={nome}
          onChangeText={setNome}
          autoCapitalize="words"
          returnKeyType="done"
          onEndEditing={() => salvarConfiguracoes({ nomeUsuario: nome.trim() })}
        />
      </View>

      <View style={styles.card}>
        <Text style={tipografia.rotulo}>META SEMANAL DE TREINOS</Text>
        <View style={styles.meta}>
          <BotaoIcone icone="minus" rotulo="Diminuir meta" fundo={cores.controle} onPress={() => mudarMeta(-1)} />
          <View style={styles.valorMeta}>
            <Text style={styles.numero}>{meta}</Text>
            <Text style={tipografia.secundario}>por semana</Text>
          </View>
          <BotaoIcone icone="plus" rotulo="Aumentar meta" fundo={cores.controle} onPress={() => mudarMeta(1)} />
        </View>
      </View>

      <View style={styles.card}>
        <Text style={tipografia.rotulo}>INCREMENTO DO BOTÃO DE CARGA</Text>
        <Pilulas
          opcoes={INCREMENTOS.map((kg) => ({ valor: kg, rotulo: `${formatarNumero(kg, 2)} kg` }))}
          selecionado={config.incrementoCargaKg}
          aoEscolher={(incrementoCargaKg) => salvarConfiguracoes({ incrementoCargaKg })}
        />
      </View>

      <View style={styles.card}>
        <View style={styles.linhaEntre}>
          <Text style={tipografia.rotulo}>LEMBRETES DE ÁGUA</Text>
          <Switch
            accessibilityLabel="Lembretes de água"
            value={config.lembreteAguaAtivo}
            onValueChange={alternarLembretes}
            trackColor={{ false: cores.elevada, true: cores.aguaAbaixoDaMeta }}
            thumbColor={config.lembreteAguaAtivo ? cores.agua : cores.textoSecundario}
          />
        </View>
        {config.lembreteAguaAtivo ? (
          <>
            <View style={styles.linhaEntre}>
              <Hora
                rotulo="Das"
                valor={config.lembreteAguaInicio}
                aoMudar={(h) => salvarConfiguracoes({ lembreteAguaInicio: Math.min(h, config.lembreteAguaFim) })}
              />
              <Hora
                rotulo="às"
                valor={config.lembreteAguaFim}
                aoMudar={(h) => salvarConfiguracoes({ lembreteAguaFim: Math.max(h, config.lembreteAguaInicio) })}
              />
            </View>
            <Pilulas
              opcoes={[1, 2, 3].map((h) => ({ valor: h, rotulo: `A cada ${h} h` }))}
              selecionado={config.lembreteAguaIntervaloH}
              aoEscolher={(lembreteAguaIntervaloH) => salvarConfiguracoes({ lembreteAguaIntervaloH })}
              cor={cores.agua}
            />
            <Text style={tipografia.secundario}>
              A notificação tem um botão "+ {config.copoMl} ml". Batendo a meta, os lembretes do dia param.
            </Text>
          </>
        ) : null}
      </View>

      <View style={styles.card}>
        <Text style={tipografia.rotulo}>WIDGETS</Text>
        {temRecursosNativos ? (
          <>
            <Text style={tipografia.secundario}>
              Coloque na tela inicial: água (2×2) com registro rápido, próximo treino (4×2) e métricas
              (4×4). Segurar o ícone do app também mostra atalhos.
            </Text>
            <Botao titulo="Widget de água" icone="droplet" variante="secundario" onPress={() => fixar('Agua')} />
            <Botao titulo="Widget de treino" icone="activity" variante="secundario" onPress={() => fixar('Treino')} />
            <Botao titulo="Widget de métricas" icone="bar-chart-2" variante="secundario" onPress={() => fixar('Metricas')} />
          </>
        ) : (
          <Text style={tipografia.secundario}>
            Widgets e atalhos do ícone só existem no app instalado (APK). No Expo Go eles ficam
            desligados.
          </Text>
        )}
      </View>

      <View style={styles.card}>
        <Text style={tipografia.rotulo}>BACKUP</Text>
        <Text style={tipografia.secundario}>
          Seus dados ficam só neste aparelho. Exporte um backup de vez em quando e guarde no Drive
          ou no e-mail — se o celular quebrar, é ele que salva seu histórico.
        </Text>
        <Botao
          titulo="Exportar backup"
          icone="upload"
          variante="secundario"
          desabilitado={ocupado}
          onPress={exportar}
        />
        <Botao titulo="Restaurar backup" icone="download" variante="fantasma" onPress={restaurar} />
      </View>
    </Tela>
  );
}

function Hora({ rotulo, valor, aoMudar }: { rotulo: string; valor: number; aoMudar: (h: number) => void }) {
  return (
    <View style={styles.hora}>
      <Text style={tipografia.secundario}>{rotulo}</Text>
      <BotaoIcone
        icone="minus"
        rotulo={`${rotulo}: uma hora antes`}
        fundo={cores.controle}
        tamanho={40}
        onPress={() => aoMudar(Math.max(0, valor - 1))}
      />
      <Text style={styles.valorHora}>{valor}h</Text>
      <BotaoIcone
        icone="plus"
        rotulo={`${rotulo}: uma hora depois`}
        fundo={cores.controle}
        tamanho={40}
        onPress={() => aoMudar(Math.min(23, valor + 1))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: cores.superficie, borderRadius: raios.card, padding: 18, gap: 12 },
  linhaEntre: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  hora: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  valorHora: { minWidth: 36, textAlign: 'center', fontFamily: fontes.numero, fontSize: 24, color: cores.texto },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  valorMeta: { alignItems: 'center' },
  numero: { fontFamily: fontes.numero, fontSize: 44, lineHeight: 46, color: cores.texto },
});
