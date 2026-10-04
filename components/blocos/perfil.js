import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';

// Provisória: o login com Firebase foi removido. O perfil volta junto com o banco local (passo 3).
export default function PerfilScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.titulo}>Perfil</Text>
      <View style={styles.card}>
        <Feather name="user" size={28} color="#A1A1A6" />
        <Text style={styles.texto}>Em breve: seus dados, metas e backup.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A0B',
    paddingHorizontal: 20,
    paddingTop: 56,
    gap: 16,
  },
  titulo: {
    color: '#F5F5F2',
    fontSize: 34,
    fontWeight: 'bold',
  },
  card: {
    backgroundColor: '#161618',
    borderRadius: 24,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  texto: {
    flex: 1,
    color: '#A1A1A6',
    fontSize: 16,
  },
});
