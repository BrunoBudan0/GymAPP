import { lerConfiguracoes } from '../features/configuracoes/repo';
import { registrarAgua } from '../features/hidratacao/repo';
import { buscarProximoTreino, buscarSessaoAberta } from '../features/treinos/sessoes';
import { temRecursosNativos } from '../lib/plataforma';
import { irPara } from '../navegacao/ref';

type BibliotecaAtalhos = typeof import('expo-quick-actions');
const biblioteca = (): BibliotecaAtalhos => require('expo-quick-actions');

type Atalho = { id: 'treino' | 'agua' | 'historico'; title: string; icon: string; params?: { treinoId: string } };

/** Atalhos ao segurar o ícone do app. O de treino muda conforme o próximo do rodízio. */
export async function atualizarAtalhos() {
  if (!temRecursosNativos) return;
  const [config, aberta, proximo] = await Promise.all([
    lerConfiguracoes(),
    buscarSessaoAberta(),
    buscarProximoTreino(),
  ]);

  const itens: Atalho[] = [];
  if (aberta?.treinoId) {
    itens.push({ id: 'treino', title: `Continuar ${aberta.nomeTreino ?? 'treino'}`, icon: 'atalho_treino', params: { treinoId: aberta.treinoId } });
  } else if (proximo && proximo.totalExercicios > 0) {
    itens.push({ id: 'treino', title: `Iniciar ${proximo.nome}`, icon: 'atalho_treino', params: { treinoId: proximo.id } });
  }
  itens.push({ id: 'agua', title: `+ ${config.copoMl} ml de água`, icon: 'atalho_agua' });
  itens.push({ id: 'historico', title: 'Histórico de treinos', icon: 'atalho_historico' });

  await biblioteca()
    .setItems(itens)
    .catch((erro: unknown) => console.warn('[atalhos]', erro));
}

async function executarAtalho(atalho: { id: string; params?: Record<string, unknown> | null }) {
  if (atalho.id === 'treino' && typeof atalho.params?.treinoId === 'string') {
    irPara.execucao(atalho.params.treinoId);
  } else if (atalho.id === 'agua') {
    const config = await lerConfiguracoes();
    await registrarAgua(config.copoMl);
    irPara.hidratacao();
  } else if (atalho.id === 'historico') {
    irPara.historico();
  }
}

/** Trata o atalho que abriu o app e os próximos. Retorna a função para parar de ouvir. */
export function ouvirAtalhos() {
  if (!temRecursosNativos) return () => {};
  const atalhos = biblioteca();
  if (atalhos.initial) executarAtalho(atalhos.initial);
  const inscricao = atalhos.addListener((atalho) => executarAtalho(atalho));
  return () => inscricao.remove();
}
