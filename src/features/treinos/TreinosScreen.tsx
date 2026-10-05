import type { StackScreenProps } from '@react-navigation/stack';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Botao, BotaoIcone } from '../../components/Botao';
import { Campo, Folha } from '../../components/Folha';
import { Tela } from '../../components/Tela';
import { Vazio } from '../../components/Vazio';
import { sessoes, treinoExercicios, treinos } from '../../db/schema';
import { useConsulta } from '../../db/useConsulta';
import type { TreinoParams } from '../../navegacao/tipos';
import { cores, raios, tipografia } from '../../theme';
import { criarTreino, listarTreinos, moverTreino, type TreinoResumo } from './repo';
import { buscarProximoTreino } from './sessoes';
import { useIniciarTreino } from './useIniciarTreino';

type Props = StackScreenProps<TreinoParams, 'ListaTreinos'>;

export function TreinosScreen({ navigation }: Props) {
  const iniciarTreino = useIniciarTreino();
  const lista = useConsulta(listarTreinos, [treinos, treinoExercicios]);
  const proximo = useConsulta(buscarProximoTreino, [treinos, treinoExercicios, sessoes]);
  const [organizando, setOrganizando] = useState(false);
  const [criando, setCriando] = useState(false);
  const [nome, setNome] = useState('');

  async function criar() {
    if (!nome.trim()) {
      Alert.alert('Dê um nome ao treino', 'Por exemplo: "Treino A" ou "Costas e bíceps".');
      return;
    }
    const id = await criarTreino(nome);
    setCriando(false);
    setNome('');
    navigation.navigate('FichaTreino', { treinoId: id });
  }

  function iniciar(treino: TreinoResumo) {
    if (treino.totalExercicios === 0) {
      Alert.alert('Treino vazio', 'Adicione exercícios antes de iniciar.');
      navigation.navigate('FichaTreino', { treinoId: treino.id });
      return;
    }
    iniciarTreino(treino.id);
  }

  return (
    <Tela
      preta
      rodape={<Botao titulo="Novo treino" icone="plus" onPress={() => setCriando(true)} />}
    >
      <View style={styles.cabecalho}>
        <Text style={tipografia.tituloTela}>Treinos</Text>
        <View style={styles.setas}>
          <BotaoIcone
            icone="clock"
            rotulo="Histórico e evolução"
            fundo={cores.superficieTreino}
            onPress={() => navigation.navigate('Historico')}
          />
          {lista && lista.length > 1 ? (
            <BotaoIcone
              icone={organizando ? 'check' : 'list'}
              rotulo={organizando ? 'Concluir organização' : 'Organizar ordem dos treinos'}
              fundo={organizando ? cores.treino : cores.superficieTreino}
              cor={organizando ? cores.preto : cores.texto}
              onPress={() => setOrganizando(!organizando)}
            />
          ) : null}
        </View>
      </View>
      {organizando ? (
        <Text style={tipografia.secundario}>
          A ordem define o rodízio: depois do último treino feito, o app sugere o seguinte.
        </Text>
      ) : null}

      {lista?.length === 0 ? (
        <Vazio
          icone="activity"
          titulo="Nenhum treino ainda"
          texto='Crie seu primeiro treino, por exemplo "Treino A", e depois adicione os exercícios.'
        />
      ) : null}

      {lista?.map((treino, i) => (
        <Pressable
          key={treino.id}
          accessibilityRole="button"
          accessibilityLabel={`Abrir ficha do ${treino.nome}`}
          onPress={() => navigation.navigate('FichaTreino', { treinoId: treino.id })}
          style={({ pressed }) => [styles.card, pressed && { opacity: 0.8 }]}
        >
          <View style={styles.info}>
            {proximo?.id === treino.id ? (
              <Text style={[tipografia.rotulo, { color: cores.treino }]}>PRÓXIMO</Text>
            ) : null}
            <Text style={tipografia.tituloCard}>{treino.nome}</Text>
            <Text style={tipografia.secundario}>
              {treino.totalExercicios} exercício{treino.totalExercicios === 1 ? '' : 's'}
            </Text>
          </View>
          {organizando ? (
            <View style={styles.setas}>
              <BotaoIcone
                icone="chevron-up"
                rotulo={`Mover ${treino.nome} para cima`}
                fundo={cores.controle}
                cor={i === 0 ? cores.textoInativo : cores.texto}
                onPress={() => moverTreino(treino.id, -1)}
              />
              <BotaoIcone
                icone="chevron-down"
                rotulo={`Mover ${treino.nome} para baixo`}
                fundo={cores.controle}
                cor={i === lista.length - 1 ? cores.textoInativo : cores.texto}
                onPress={() => moverTreino(treino.id, 1)}
              />
            </View>
          ) : (
            <BotaoIcone
              icone="play"
              rotulo={`Iniciar ${treino.nome}`}
              fundo={cores.treino}
              cor={cores.preto}
              tamanho={52}
              onPress={() => iniciar(treino)}
            />
          )}
        </Pressable>
      ))}

      <Folha visivel={criando} titulo="Novo treino" aoFechar={() => setCriando(false)}>
        <Campo
          rotulo="Nome"
          placeholder="Ex.: Treino A"
          value={nome}
          onChangeText={setNome}
          autoFocus
          returnKeyType="done"
          onSubmitEditing={criar}
        />
        <Botao titulo="Criar e adicionar exercícios" onPress={criar} />
      </Folha>
    </Tela>
  );
}

const styles = StyleSheet.create({
  cabecalho: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  card: {
    backgroundColor: cores.superficieTreino,
    borderRadius: raios.card - 4,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  info: { flex: 1, gap: 4 },
  setas: { flexDirection: 'row', gap: 8 },
});
