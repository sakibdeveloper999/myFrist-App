import React, { useState } from 'react';
import { StyleSheet, Text, View, ScrollView, TextInput, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import Colors from '../../constants/colors';
import { Ionicons } from '@expo/vector-icons';
import apiClient from '../../hooks/api';

export default function Translator() {
  const [sourceText, setSourceText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [loading, setLoading] = useState(false);
  const [isEnglishToBangla, setIsEnglishToBangla] = useState(true);

  const handleTranslate = async () => {
    if (!sourceText.trim()) {
      Alert.alert('Empty Input', 'Please enter text to translate.');
      return;
    }

    setLoading(true);
    setTranslatedText('');
    try {
      const response = await apiClient.post('/ai/translate', {
        text: sourceText,
        direction: isEnglishToBangla ? 'en-bn' : 'bn-en'
      });
      setTranslatedText(response.data.translation);
    } catch (e) {
      console.error('Translation error:', e);
      Alert.alert('Translation Error', 'Failed to fetch translation from server.');
    } finally {
      setLoading(false);
    }
  };

  const handleSwapDirection = () => {
    setIsEnglishToBangla(!isEnglishToBangla);
    setSourceText(translatedText);
    setTranslatedText(sourceText);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Academic Translator</Text>
        <Text style={styles.cardDesc}>Translate phrases or long passages between English and Bangla quickly to assist your exam revisions.</Text>

        {/* Translation Mode Toggler */}
        <View style={styles.toggleRow}>
          <Text style={styles.langLabel}>{isEnglishToBangla ? 'English' : 'Bangla'}</Text>
          <TouchableOpacity style={styles.swapBtn} onPress={handleSwapDirection}>
            <Ionicons name="swap-horizontal" size={20} color={Colors.dark.primary} />
          </TouchableOpacity>
          <Text style={styles.langLabel}>{isEnglishToBangla ? 'Bangla' : 'English'}</Text>
        </View>

        <TextInput
          style={styles.input}
          placeholder={isEnglishToBangla ? "Type English text here..." : "এখানে বাংলা টেক্সট লিখুন..."}
          placeholderTextColor={Colors.dark.textMuted}
          value={sourceText}
          onChangeText={setSourceText}
          multiline
          numberOfLines={4}
        />

        <TouchableOpacity 
          style={styles.button} 
          onPress={handleTranslate}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="language" size={18} color="#fff" style={{ marginRight: 6 }} />
              <Text style={styles.buttonText}>Translate</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* output text display */}
      {translatedText !== '' && (
        <View style={styles.card}>
          <Text style={styles.resultTitle}>Translation Output</Text>
          <Text style={styles.translationText}>{translatedText}</Text>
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
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    marginBottom: 16,
    backgroundColor: Colors.dark.surfaceSecondary,
    borderRadius: 8,
    padding: 8,
  },
  langLabel: {
    color: Colors.dark.text,
    fontWeight: 'bold',
    fontSize: 14,
  },
  swapBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.dark.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    backgroundColor: Colors.dark.surfaceSecondary,
    borderWidth: 1,
    borderColor: Colors.dark.borderSecondary,
    borderRadius: 8,
    padding: 12,
    color: Colors.dark.text,
    fontSize: 14.5,
    minHeight: 100,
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
    fontSize: 14,
    fontWeight: 'bold',
    color: Colors.dark.primary,
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  translationText: {
    color: Colors.dark.text,
    fontSize: 15,
    lineHeight: 22,
  },
});
