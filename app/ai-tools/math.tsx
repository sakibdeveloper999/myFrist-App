import React, { useState } from 'react';
import { StyleSheet, Text, View, ScrollView, TextInput, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import Colors from '../../constants/colors';
import { Ionicons } from '@expo/vector-icons';
import apiClient from '../../hooks/api';

export default function MathSolver() {
  const [equation, setEquation] = useState('');
  const [solution, setSolution] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSolve = async () => {
    if (!equation.trim()) {
      Alert.alert('Empty Input', 'Please type or paste a math equation to solve.');
      return;
    }

    setLoading(true);
    setSolution('');
    try {
      const response = await apiClient.post('/ai/math', { equation });
      setSolution(response.data.solution);
      
      // Log a quick study session as a side effect
      await apiClient.post('/progress/session', {
        subject: 'Mathematics',
        type: 'free',
        durationMin: 5
      });
    } catch (e) {
      console.error('Math solving error:', e);
      Alert.alert('Solver Error', 'Failed to resolve equations from server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Solve Step-by-Step</Text>
        <Text style={styles.cardDesc}>Type any arithmetic, algebra, calculus, or physics formula. Claude will resolve it step-by-step.</Text>

        <TextInput
          style={styles.input}
          placeholder="e.g. Solve 2x + 5 = 15 or differentiate x^2"
          placeholderTextColor={Colors.dark.textMuted}
          value={equation}
          onChangeText={setEquation}
          multiline
          numberOfLines={3}
        />

        <TouchableOpacity 
          style={styles.button} 
          onPress={handleSolve}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="calculator" size={18} color="#fff" style={{ marginRight: 6 }} />
              <Text style={styles.buttonText}>Solve Equation</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Render outputs */}
      {solution !== '' && (
        <View style={styles.card}>
          <Text style={styles.resultTitle}>Solution Workflow</Text>
          <Text style={styles.solutionText}>{solution}</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.bg,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.borderSecondary,
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.dark.text,
    marginBottom: 6,
  },
  cardDesc: {
    fontSize: 12,
    color: Colors.dark.textSecondary,
    lineHeight: 18,
    marginBottom: 16,
  },
  input: {
    backgroundColor: Colors.dark.surfaceSecondary,
    borderWidth: 1,
    borderColor: Colors.dark.borderSecondary,
    borderRadius: 8,
    padding: 12,
    color: Colors.dark.text,
    fontSize: 14.5,
    minHeight: 80,
    textAlignVertical: 'top',
    marginBottom: 16,
  },
  button: {
    backgroundColor: Colors.dark.primary,
    borderRadius: 8,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14.5,
  },
  resultTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: Colors.dark.green,
    marginBottom: 12,
  },
  solutionText: {
    color: Colors.dark.text,
    fontSize: 14,
    lineHeight: 22,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
});
