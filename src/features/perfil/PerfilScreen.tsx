import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { Botao, BotaoIcone } from '../../components/Botao';
import { Campo } from '../../components/Folha';
import { Pilulas } from '../../components/Pilulas';
import { formatarNumero } from '../../lib/texto';
import { Tela } from '../../components/Tela';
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

const styles = StyleSheet.create({
  card: { backgroundColor: cores.superficie, borderRadius: raios.card, padding: 18, gap: 12 },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  valorMeta: { alignItems: 'center' },
  numero: { fontFamily: fontes.numero, fontSize: 44, lineHeight: 46, color: cores.texto },
});
