import React, { useState } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, ActivityIndicator, Alert, TextInput } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Speech from 'expo-speech';
import Colors from '../../constants/colors';
import { Ionicons } from '@expo/vector-icons';
import apiClient from '../../hooks/api';

type TabName = 'text' | 'summary' | 'explain' | 'quiz' | 'listen';

interface QuizQuestion {
  question: string;
  options: string[];
  correct: string;
  explanation: string;
  topic: string;
}

export default function SmartScan() {
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [extractedText, setExtractedText] = useState('');
  
  // Tabs states
  const [activeTab, setActiveTab] = useState<TabName>('text');
  const [summaryText, setSummaryText] = useState('');
  const [explanationText, setExplanationText] = useState('');
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  
  // Loading flags
  const [loadingOcr, setLoadingOcr] = useState(false);
  const [loadingTab, setLoadingTab] = useState(false);
  const [savingNote, setSavingNote] = useState(false);
  const [noteTitle, setNoteTitle] = useState('Scanned Textbook Note');

  const handlePickImage = async (useCamera: boolean = false) => {
    try {
      let result;
      if (useCamera) {
        // Request camera permission
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          Alert.alert('Permission Denied', 'Camera access is required to scan document.');
          return;
        }
        result = await ImagePicker.launchCameraAsync({
          mediaTypes: 'images',
          allowsEditing: true,
          quality: 0.5,
          base64: true
        });
      } else {
        // Gallery select
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          Alert.alert('Permission Denied', 'Gallery access is required to pick an image.');
          return;
        }
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: 'images',
          allowsEditing: true,
          quality: 0.5,
          base64: true
        });
      }

      if (!result.canceled && result.assets && result.assets[0].base64) {
        setImageBase64(result.assets[0].base64);
        runOcrScan(result.assets[0].base64);
      }
    } catch (e) {
      console.error('Image picking error:', e);
      Alert.alert('Error', 'Failed to capture or pick image.');
    }
  };

  const runOcrScan = async (base64Data: string) => {
    setLoadingOcr(true);
    setExtractedText('');
    setSummaryText('');
    setExplanationText('');
    setQuizQuestions([]);
    setActiveTab('text');
    
    // Stop speaking if active
    if (isSpeaking) {
      Speech.stop();
      setIsSpeaking(false);
    }

    try {
      const response = await apiClient.post('/scan/ocr', {
        imageBase64: base64Data,
        mediaType: 'image/jpeg'
      });
      setExtractedText(response.data.text);
    } catch (e) {
      console.error('OCR API Error:', e);
      Alert.alert('Scan Failed', 'Failed to extract text. Using default text mockup for demonstration.');
      // Offline fallback mock data
      setExtractedText(`Chapter 4: Work, Energy and Power\n\n1. Work: Work is done when a force acting on a body displaces it.\nFormula: W = F * s\nWhere F is force in Newtons and s is displacement in meters.\nSI Unit: Joule (J)\n\n2. Kinetic Energy (KE): The energy possessed by an object due to its motion.\nFormula: KE = 0.5 * m * v^2\nWhere m is mass (kg) and v is velocity (m/s).\n\n3. Potential Energy (PE): The energy stored in an object due to its position or state.\nFormula: PE = m * g * h\nWhere g is 9.8 m/s^2 on Earth, and h is height in meters.`);
    } finally {
      setLoadingOcr(false);
    }
  };

  // Trigger Mock Camera directly for quick developer testing
  const handleMockCamera = () => {
    runOcrScan("mock_base64_camera_trigger");
  };

  const handleTabChange = async (tab: TabName) => {
    setActiveTab(tab);
    if (!extractedText) return;

    setLoadingTab(true);
    try {
      if (tab === 'summary' && !summaryText) {
        const response = await apiClient.post('/ai/simplify', { content: extractedText, mode: 'summary' });
        setSummaryText(response.data.result);
      } else if (tab === 'explain' && !explanationText) {
        const response = await apiClient.post('/ai/simplify', { content: extractedText, mode: 'explain' });
        setExplanationText(response.data.result);
      } else if (tab === 'quiz' && quizQuestions.length === 0) {
        const response = await apiClient.post('/ai/quiz', { text: extractedText });
        setQuizQuestions(response.data.questions || []);
      } else if (tab === 'listen') {
        // Trigger Speak
        handleSpeakToggle();
      }
    } catch (e) {
      console.error(`Error loading tab data for ${tab}:`, e);
    } finally {
      setLoadingTab(false);
    }
  };

  const handleSpeakToggle = () => {
    if (isSpeaking) {
      Speech.stop();
      setIsSpeaking(false);
    } else {
      setIsSpeaking(true);
      Speech.speak(extractedText, {
        onDone: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false)
      });
    }
  };

  const handleSaveNote = async () => {
    if (!extractedText) return;
    
    setSavingNote(true);
    try {
      await apiClient.post('/scan/notes', {
        title: noteTitle,
        content: extractedText,
        summary: summaryText || 'Textbook scanned note.',
        subject: 'General Science',
        source: 'scan'
      });
      Alert.alert('Note Saved', 'Your scanned notes has been saved in the cloud.');
    } catch (e) {
      console.error('Note save error:', e);
      Alert.alert('Save Failed', 'Server error saving note.');
    } finally {
      setSavingNote(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Upload snaps options */}
      {!extractedText && !loadingOcr ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Document Camera Scan</Text>
          <Text style={styles.cardDesc}>Snap a textbook page to automatically extract equations and notes, create revision flashcards, or hear it read-aloud.</Text>

          <View style={styles.uploadRow}>
            <TouchableOpacity style={styles.uploadBtn} onPress={() => handlePickImage(true)}>
              <Ionicons name="camera" size={32} color={Colors.dark.primary} />
              <Text style={styles.uploadText}>Use Camera</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.uploadBtn} onPress={() => handlePickImage(false)}>
              <Ionicons name="images" size={32} color={Colors.dark.cyan} />
              <Text style={styles.uploadText}>Pick Gallery</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.mockBtn} onPress={handleMockCamera}>
            <Ionicons name="sparkles-outline" size={16} color={Colors.dark.primary} />
            <Text style={styles.mockBtnText}>Simulate Camera Scan (Mock)</Text>
          </TouchableOpacity>
        </View>
      ) : loadingOcr ? (
        <View style={[styles.card, { alignItems: 'center', paddingVertical: 40 }]}>
          <ActivityIndicator size="large" color={Colors.dark.primary} />
          <Text style={styles.loadingText}>Extracting text using Claude Vision OCR...</Text>
        </View>
      ) : (
        /* Results View */
        <View>
          {/* Note details edit */}
          <View style={[styles.card, { paddingVertical: 12 }]}>
            <Text style={styles.label}>Note Title</Text>
            <View style={styles.titleRow}>
              <TextInput
                style={styles.titleInput}
                value={noteTitle}
                onChangeText={setNoteTitle}
              />
              <TouchableOpacity style={styles.saveBtn} onPress={handleSaveNote} disabled={savingNote}>
                {savingNote ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.saveBtnText}>Save</Text>}
              </TouchableOpacity>
            </View>
          </View>

          {/* Results custom tabs */}
          <View style={styles.tabsRow}>
            {(['text', 'summary', 'explain', 'quiz', 'listen'] as const).map(tab => (
              <TouchableOpacity
                key={tab}
                style={[styles.tabItem, activeTab === tab && styles.tabActive]}
                onPress={() => handleTabChange(tab)}
              >
                <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
                  {tab === 'text' ? 'Extract' : tab.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Tab content panel */}
          <View style={styles.card}>
            {loadingTab ? (
              <View style={{ paddingVertical: 40, alignItems: 'center' }}>
                <ActivityIndicator size="small" color={Colors.dark.primary} />
                <Text style={styles.loadingText}>Simplifying notes...</Text>
              </View>
            ) : (
              <View>
                {activeTab === 'text' && (
                  <Text style={styles.extractedContentText}>{extractedText}</Text>
                )}

                {activeTab === 'summary' && (
                  <Text style={styles.extractedContentText}>{summaryText || 'Click to load AI summary.'}</Text>
                )}

                {activeTab === 'explain' && (
                  <Text style={styles.extractedContentText}>{explanationText || 'Click to load simplified explainers.'}</Text>
                )}

                {activeTab === 'quiz' && (
                  <View style={styles.quizList}>
                    {quizQuestions.length === 0 ? (
                      <Text style={styles.loadingText}>No questions generated.</Text>
                    ) : (
                      quizQuestions.map((q, idx) => (
                        <View key={idx} style={styles.quizItem}>
                          <Text style={styles.quizQ}>{idx + 1}. {q.question}</Text>
                          {q.options.map((opt, i) => (
                            <Text key={i} style={styles.quizOpt}>{opt}</Text>
                          ))}
                          <Text style={styles.quizAns}>Correct: {q.correct}</Text>
                        </View>
                      ))
                    )}
                  </View>
                )}

                {activeTab === 'listen' && (
                  <View style={{ alignItems: 'center', paddingVertical: 20 }}>
                    <TouchableOpacity style={styles.speakBtn} onPress={handleSpeakToggle}>
                      <Ionicons name={isSpeaking ? "square" : "play"} size={28} color="#fff" />
                      <Text style={styles.speakBtnText}>{isSpeaking ? 'Stop Reading' : 'Listen Note Aloud'}</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}
          </View>

          <TouchableOpacity style={styles.resetBtn} onPress={() => setExtractedText('')}>
            <Text style={styles.resetBtnText}>Scan Another Page</Text>
          </TouchableOpacity>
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
  uploadRow: {
    flexDirection: 'row',
    gap: 16,
    marginVertical: 10,
  },
  uploadBtn: {
    flex: 1,
    backgroundColor: Colors.dark.surfaceSecondary,
    borderWidth: 1.5,
    borderColor: Colors.dark.borderSecondary,
    borderRadius: 12,
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  uploadText: {
    color: Colors.dark.text,
    fontSize: 13,
    fontWeight: 'bold',
  },
  mockBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    borderRadius: 8,
    paddingVertical: 10,
    marginTop: 16,
    backgroundColor: Colors.dark.primaryGlow,
  },
  mockBtnText: {
    color: Colors.dark.primary,
    fontSize: 12,
    fontWeight: 'bold',
  },
  loadingText: {
    color: Colors.dark.textSecondary,
    fontSize: 13,
    marginTop: 16,
    textAlign: 'center',
  },
  label: {
    fontSize: 10,
    color: Colors.dark.textSecondary,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  titleRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  titleInput: {
    flex: 1,
    color: Colors.dark.text,
    fontWeight: 'bold',
    fontSize: 15,
    backgroundColor: Colors.dark.surfaceSecondary,
    borderRadius: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: Colors.dark.borderSecondary,
  },
  saveBtn: {
    backgroundColor: Colors.dark.primary,
    borderRadius: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  saveBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 13,
  },
  tabsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: Colors.dark.surface,
    borderRadius: 8,
    padding: 4,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.dark.borderSecondary,
  },
  tabItem: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 6,
  },
  tabActive: {
    backgroundColor: Colors.dark.primaryGlow,
  },
  tabText: {
    color: Colors.dark.textSecondary,
    fontSize: 11,
    fontWeight: 'bold',
  },
  tabTextActive: {
    color: Colors.dark.primary,
  },
  extractedContentText: {
    color: Colors.dark.text,
    fontSize: 14.5,
    lineHeight: 22,
  },
  quizList: {
    gap: 16,
  },
  quizItem: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.dark.borderSecondary,
    paddingBottom: 12,
  },
  quizQ: {
    color: Colors.dark.text,
    fontSize: 14.5,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  quizOpt: {
    color: Colors.dark.textSecondary,
    fontSize: 13,
    paddingLeft: 12,
    marginVertical: 2,
  },
  quizAns: {
    color: Colors.dark.green,
    fontWeight: 'bold',
    fontSize: 12,
    marginTop: 6,
    paddingLeft: 12,
  },
  speakBtn: {
    flexDirection: 'row',
    backgroundColor: Colors.dark.primary,
    borderRadius: 24,
    paddingVertical: 12,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 8,
  },
  speakBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  resetBtn: {
    borderWidth: 1.5,
    borderColor: Colors.dark.border,
    backgroundColor: Colors.dark.surface,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  resetBtnText: {
    color: Colors.dark.primary,
    fontWeight: 'bold',
    fontSize: 13.5,
  },
});
