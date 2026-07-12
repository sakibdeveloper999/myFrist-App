import React, { useState } from 'react';
import { StyleSheet, Text, View, ScrollView, TextInput, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import Colors from '../../constants/colors';
import { Ionicons } from '@expo/vector-icons';
import apiClient from '../../hooks/api';

interface QuizQuestion {
  question: string;
  options: string[];
  correct: string; // 'A' | 'B' | 'C' | 'D'
  explanation: string;
  topic: string;
}

export default function Quiz() {
  const [topic, setTopic] = useState('');
  const [studyText, setStudyText] = useState('');
  const [loading, setLoading] = useState(false);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  
  // Quiz running states
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [showExplanation, setShowExplanation] = useState(false);
  const [quizFinished, setQuizFinished] = useState(false);
  const [savingResult, setSavingResult] = useState(false);

  const handleGenerate = async () => {
    const textToUse = studyText.trim() || `Chemistry topic: ${topic.trim() || 'General Chemistry principles'}`;
    
    setLoading(true);
    setQuestions([]);
    setCurrentIdx(0);
    setAnswers([]);
    setShowExplanation(false);
    setQuizFinished(false);

    try {
      const response = await apiClient.post('/ai/quiz', {
        text: textToUse,
        count: 5
      });
      
      if (response.data.questions && response.data.questions.length > 0) {
        setQuestions(response.data.questions);
      } else {
        Alert.alert('Generation Error', 'AI failed to generate quiz. Try using more text details.');
      }
    } catch (e) {
      console.error('Failed to generate quiz:', e);
      Alert.alert('Server Error', 'Failed to generate quiz.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOption = (optChar: string) => {
    if (showExplanation) return; // wait till next

    const updated = [...answers];
    updated[currentIdx] = optChar;
    setAnswers(updated);
    setShowExplanation(true);
  };

  const handleNext = () => {
    setShowExplanation(false);
    if (currentIdx < questions.length - 1) {
      setCurrentIdx(currentIdx + 1);
    } else {
      finishQuiz();
    }
  };

  const finishQuiz = async () => {
    setQuizFinished(true);
    setSavingResult(true);

    // Compute score
    let corrects = 0;
    const formattedQuestions = questions.map((q, idx) => {
      const isCorrect = answers[idx] === q.correct;
      if (isCorrect) corrects++;
      return {
        question: q.question,
        options: q.options,
        correct: q.correct,
        userAnswer: answers[idx] || '',
        isCorrect
      };
    });

    const finalScore = Math.round((corrects / questions.length) * 100);

    try {
      // Save Quiz results to database
      await apiClient.post('/progress/quiz', {
        subject: 'General Science',
        topic: topic || 'General Topic',
        questions: formattedQuestions,
        score: finalScore,
        totalQuestions: questions.length
      });

      // Log study session for study minutes stats
      await apiClient.post('/progress/session', {
        subject: 'General Science',
        type: 'free',
        durationMin: 10
      });
    } catch (err) {
      console.error('Failed to save quiz results:', err);
    } finally {
      setSavingResult(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return Colors.dark.green;
    if (score >= 50) return Colors.dark.amber;
    return Colors.dark.red;
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {questions.length === 0 && !quizFinished ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Quiz Generator</Text>
          <Text style={styles.cardDesc}>Enter a study topic or paste textbook notes, and our AI will create 5 interactive multiple choice questions.</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Study Topic</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Thermodynamics, Periodic Table"
              placeholderTextColor={Colors.dark.textMuted}
              value={topic}
              onChangeText={setTopic}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Or Paste Study Materials (Optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="Paste textbook page content to generate quiz directly from text..."
              placeholderTextColor={Colors.dark.textMuted}
              value={studyText}
              onChangeText={setStudyText}
              multiline
              numberOfLines={4}
            />
          </View>

          <TouchableOpacity 
            style={styles.button} 
            onPress={handleGenerate}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="sparkles" size={18} color="#fff" style={{ marginRight: 6 }} />
                <Text style={styles.buttonText}>Generate Quiz</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      ) : !quizFinished ? (
        /* Quiz runner view */
        <View style={styles.card}>
          <View style={styles.progressRow}>
            <Text style={styles.progressText}>Question {currentIdx + 1} of {questions.length}</Text>
            <Text style={styles.topicText}>{questions[currentIdx].topic}</Text>
          </View>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: `${((currentIdx + 1) / questions.length) * 100}%` }]} />
          </View>

          <Text style={styles.questionText}>{questions[currentIdx].question}</Text>

          <View style={styles.optionsList}>
            {questions[currentIdx].options.map((option, idx) => {
              const optChar = option[0]; // 'A', 'B', 'C', 'D'
              const isSelected = answers[currentIdx] === optChar;
              const isCorrectOpt = questions[currentIdx].correct === optChar;
              
              let optStyle = styles.optionBtn;
              let textStyle = styles.optionText;

              if (showExplanation) {
                if (isCorrectOpt) {
                  optStyle = [styles.optionBtn, styles.optionCorrect];
                  textStyle = [styles.optionText, styles.textWhite];
                } else if (isSelected && !isCorrectOpt) {
                  optStyle = [styles.optionBtn, styles.optionIncorrect];
                  textStyle = [styles.optionText, styles.textWhite];
                }
              } else if (isSelected) {
                optStyle = [styles.optionBtn, styles.optionSelected];
                textStyle = [styles.optionText, styles.textWhite];
              }

              return (
                <TouchableOpacity
                  key={idx}
                  style={optStyle}
                  onPress={() => handleSelectOption(optChar)}
                  disabled={showExplanation}
                >
                  <Text style={textStyle}>{option}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {showExplanation && (
            <View style={styles.explanationBox}>
              <View style={styles.expHeader}>
                <Ionicons 
                  name={answers[currentIdx] === questions[currentIdx].correct ? "checkmark-circle" : "close-circle"} 
                  size={20} 
                  color={answers[currentIdx] === questions[currentIdx].correct ? Colors.dark.green : Colors.dark.red} 
                />
                <Text style={[
                  styles.expTitle,
                  { color: answers[currentIdx] === questions[currentIdx].correct ? Colors.dark.green : Colors.dark.red }
                ]}>
                  {answers[currentIdx] === questions[currentIdx].correct ? "Correct Answer" : "Incorrect Answer"}
                </Text>
              </View>
              <Text style={styles.expText}>{questions[currentIdx].explanation}</Text>

              <TouchableOpacity style={styles.nextBtn} onPress={handleNext}>
                <Text style={styles.nextBtnText}>
                  {currentIdx === questions.length - 1 ? 'Finish Quiz' : 'Next Question'}
                </Text>
                <Ionicons name="arrow-forward" size={16} color="#fff" />
              </TouchableOpacity>
            </View>
          )}
        </View>
      ) : (
        /* Results screen */
        <View style={[styles.card, { alignItems: 'center', paddingVertical: 32 }]}>
          <Ionicons name="trophy-outline" size={64} color={Colors.dark.primary} />
          <Text style={styles.resultTitle}>Quiz Completed!</Text>
          <Text style={styles.resultDesc}>Great job studying. Here is your scorecard:</Text>

          {savingResult ? (
            <ActivityIndicator size="small" color={Colors.dark.primary} style={{ marginVertical: 20 }} />
          ) : (
            <View style={styles.scoreRow}>
              {(() => {
                let corrects = 0;
                answers.forEach((ans, idx) => {
                  if (ans === questions[idx].correct) corrects++;
                });
                const pct = Math.round((corrects / questions.length) * 100);
                return (
                  <>
                    <Text style={[styles.scoreNumber, { color: getScoreColor(pct) }]}>{pct}%</Text>
                    <Text style={styles.scoreRatio}>Score: {corrects} / {questions.length} correct</Text>
                  </>
                );
              })()}
            </View>
          )}

          <TouchableOpacity style={styles.resetBtn} onPress={() => setQuestions([])}>
            <Text style={styles.resetBtnText}>Take Another Quiz</Text>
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
  inputGroup: {
    marginBottom: 14,
  },
  label: {
    fontSize: 11,
    color: Colors.dark.textSecondary,
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: Colors.dark.surfaceSecondary,
    borderWidth: 1,
    borderColor: Colors.dark.borderSecondary,
    borderRadius: 8,
    padding: 12,
    color: Colors.dark.text,
    fontSize: 14,
  },
  button: {
    backgroundColor: Colors.dark.primary,
    borderRadius: 8,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  progressText: {
    color: Colors.dark.textSecondary,
    fontSize: 12,
  },
  topicText: {
    color: Colors.dark.primary,
    fontSize: 12,
    fontWeight: 'bold',
  },
  progressBarBg: {
    height: 6,
    backgroundColor: Colors.dark.surfaceSecondary,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 20,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: Colors.dark.primary,
  },
  questionText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.dark.text,
    lineHeight: 22,
    marginBottom: 20,
  },
  optionsList: {
    gap: 12,
  },
  optionBtn: {
    backgroundColor: Colors.dark.surfaceSecondary,
    borderWidth: 1,
    borderColor: Colors.dark.borderSecondary,
    borderRadius: 8,
    padding: 14,
  },
  optionSelected: {
    backgroundColor: Colors.dark.primary,
    borderColor: Colors.dark.primary,
  },
  optionCorrect: {
    backgroundColor: Colors.dark.green,
    borderColor: Colors.dark.green,
  },
  optionIncorrect: {
    backgroundColor: Colors.dark.red,
    borderColor: Colors.dark.red,
  },
  optionText: {
    color: Colors.dark.text,
    fontSize: 14,
  },
  textWhite: {
    color: '#fff',
  },
  explanationBox: {
    marginTop: 20,
    padding: 16,
    backgroundColor: Colors.dark.surfaceSecondary,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.dark.borderSecondary,
  },
  expHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  expTitle: {
    fontWeight: 'bold',
    fontSize: 14,
  },
  expText: {
    color: Colors.dark.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  nextBtn: {
    flexDirection: 'row',
    backgroundColor: Colors.dark.primary,
    padding: 12,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 16,
  },
  nextBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 13.5,
  },
  resultTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.dark.text,
    marginTop: 16,
  },
  resultDesc: {
    fontSize: 13,
    color: Colors.dark.textSecondary,
    marginTop: 6,
  },
  scoreRow: {
    alignItems: 'center',
    marginVertical: 24,
  },
  scoreNumber: {
    fontSize: 48,
    fontWeight: 'bold',
  },
  scoreRatio: {
    fontSize: 14,
    color: Colors.dark.textSecondary,
    marginTop: 6,
  },
  resetBtn: {
    backgroundColor: Colors.dark.primary,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 24,
    marginTop: 10,
  },
  resetBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
});
