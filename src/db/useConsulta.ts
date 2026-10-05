import { getTableName, type Table } from 'drizzle-orm';
import { addDatabaseChangeListener } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';

/**
 * Executa uma consulta e a repete sempre que uma das tabelas observadas mudar.
 * Diferente do useLiveQuery do Drizzle, funciona com joins, agregações e várias consultas.
 */
export function useConsulta<T>(consulta: () => Promise<T>, tabelas: Table[], deps: unknown[] = []) {
  const [dados, setDados] = useState<T>();
  const consultaAtual = useRef(consulta);
  consultaAtual.current = consulta;

  useEffect(() => {
    let ativo = true;
    let execucao = 0;
    const nomes = new Set(tabelas.map((t) => getTableName(t)));

    const executar = () => {
      const minha = ++execucao;
      consultaAtual
        .current()
        .then((resultado) => {
          if (ativo && minha === execucao) setDados(resultado);
        })
        .catch((erro) => console.warn('[db] consulta falhou', erro));
    };

    executar();
    const inscricao = addDatabaseChangeListener(({ tableName }) => {
      if (nomes.has(tableName)) executar();
    });
    return () => {
      ativo = false;
      inscricao.remove();
    };
  }, deps);

  return dados;
}
