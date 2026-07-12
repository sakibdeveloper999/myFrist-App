import React, { useState, useEffect } from 'react';
import {
  StyleSheet, Text, View, ScrollView, TouchableOpacity,
  TextInput, ActivityIndicator, Alert, Platform
} from 'react-native';
import { Calendar } from 'react-native-calendars';
import * as Haptics from 'expo-haptics';
import Colors from '../../constants/colors';
import { Ionicons } from '@expo/vector-icons';
import apiClient from '../../hooks/api';

interface Exam {
  id: string;
  title: string;
  date: string;
}

interface StudyTask {
  subject: string;
  topic: string;
  durationMin: number;
  type: string;
  priority: string;
}

export default function Planner() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [markedDates, setMarkedDates] = useState<any>({});
  const [studyTasks, setStudyTasks] = useState<Record<string, StudyTask[]>>({});

  // Selected date state
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedDateTasks, setSelectedDateTasks] = useState<StudyTask[]>([]);

  // Pomodoro states
  const [timer, setTimer] = useState(25 * 60); // 25 minutes
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [isBreak, setIsBreak] = useState(false);

  // Exam Planner states
  const [examNameInput, setExamNameInput] = useState('');
  const [examDateInput, setExamDateInput] = useState(''); // YYYY-MM-DD
  const [planningHours, setPlanningHours] = useState('2');
  const [loadingPlan, setLoadingPlan] = useState(false);

  const [refreshing, setRefreshing] = useState(false);

  const fetchPlannerData = async () => {
    try {
      const response = await apiClient.get('/planner/calendar');
      const examsList = response.data.exams || [];
      setExams(examsList);

      const calendarTasks = response.data.studyTasks || {};
      setStudyTasks(calendarTasks);

      // Build marked dates for calendar
      const marks: any = {};

      // Mark study plan days in green
      Object.keys(calendarTasks).forEach(date => {
        marks[date] = {
          marked: true,
          dotColor: Colors.dark.green,
          customStyles: {
            container: {
              backgroundColor: 'rgba(34, 197, 94, 0.1)',
            },
            text: {
              color: Colors.dark.text,
            }
          }
        };
      });

      // Mark exam days in red
      examsList.forEach((ex: Exam) => {
        marks[ex.date] = {
          selected: true,
          selectedColor: Colors.dark.red,
          marked: calendarTasks[ex.date] ? true : false,
          dotColor: Colors.dark.green,
          customStyles: {
            text: {
              fontWeight: 'bold',
              color: '#fff'
            }
          }
        };
      });

      setMarkedDates(marks);

      // Update selected date tasks if one is selected
      if (selectedDate) {
        setSelectedDateTasks(calendarTasks[selectedDate] || []);
      }
    } catch (e) {
      console.error('Error fetching calendar events:', e);
    }
  };

  useEffect(() => {
    fetchPlannerData();
  }, []);

  // Pomodoro countdown timer loop
  useEffect(() => {
    let intervalId: any = null;
    if (isTimerRunning) {
      intervalId = setInterval(() => {
        setTimer(prev => {
          if (prev <= 1) {
            clearInterval(intervalId);
            setIsTimerRunning(false);

            // Trigger haptic vibration on finish
            if (Platform.OS !== 'web') {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            }

            // Log study session completion
            logStudySession();

            Alert.alert(
              isBreak ? 'Break Finished' : 'Work Session Finished',
              isBreak ? 'Time to focus again!' : 'Great job! Take a 5-minute break.',
              [
                {
                  text: 'OK',
                  onPress: () => {
                    if (isBreak) {
                      setIsBreak(false);
                      setTimer(25 * 60);
                    } else {
                      setIsBreak(true);
                      setTimer(5 * 60);
                    }
                  }
                }
              ]
            );
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(intervalId);
  }, [isTimerRunning, isBreak]);

  const logStudySession = async () => {
    try {
      await apiClient.post('/progress/session', {
        subject: 'General Studies',
        type: 'pomodoro',
        durationMin: isBreak ? 5 : 25,
        pomodoroCount: isBreak ? 0 : 1
      });
    } catch (err) {
      console.error('Failed to log study session:', err);
    }
  };

  const handleStartStopTimer = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    setIsTimerRunning(!isTimerRunning);
  };

  const handleResetTimer = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setIsTimerRunning(false);
    setTimer(isBreak ? 5 * 60 : 25 * 60);
  };

  const formatTimerValue = () => {
    const mins = Math.floor(timer / 60);
    const secs = timer % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleDayPress = (day: { dateString: string }) => {
    const dateStr = day.dateString;
    setSelectedDate(dateStr);
    setSelectedDateTasks(studyTasks[dateStr] || []);

    if (Platform.OS !== 'web') {
      Haptics.selectionAsync();
    }

    // Update calendar marks to show selected state
    setMarkedDates((prev: any) => {
      const updated = { ...prev };
      // Clear previous selected-only highlights (not exam days)
      Object.keys(updated).forEach(d => {
        if (updated[d].selectedForView && d !== dateStr) {
          const wasExam = exams.some(ex => ex.date === d);
          if (!wasExam) {
            delete updated[d].selectedForView;
            updated[d] = {
              ...updated[d],
              selected: false,
            };
          }
        }
      });

      // Mark the new selected date
      const isExamDay = exams.some(ex => ex.date === dateStr);
      if (!isExamDay) {
        updated[dateStr] = {
          ...updated[dateStr],
          selected: true,
          selectedColor: Colors.dark.primary,
          selectedForView: true,
        };
      }
      return updated;
    });
  };

  const handleGenerateStudyPlan = async () => {
    if (!examNameInput || !examDateInput) {
      Alert.alert('Missing Input', 'Please enter both the Exam name and date.');
      return;
    }

    setLoadingPlan(true);
    try {
      // 1. Log exam date event
      await apiClient.post('/planner/exam', {
        examName: examNameInput,
        examDate: examDateInput,
        hoursPerDay: parseInt(planningHours, 10)
      });

      // 2. Generate daily study plan from Claude
      await apiClient.post('/ai/study-plan', {
        examName: examNameInput,
        examDate: examDateInput,
        hoursPerDay: parseInt(planningHours, 10)
      });

      Alert.alert('Plan Generated', 'Claude has prepared a structured daily study plan for you! Tap any date on the calendar to see your tasks.');
      setExamNameInput('');
      setExamDateInput('');
      fetchPlannerData();
    } catch (e) {
      console.error('Study plan generation failed:', e);
      Alert.alert('Planner Error', 'Failed to generate study plan. Check date formatting (YYYY-MM-DD).');
    } finally {
      setLoadingPlan(false);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return Colors.dark.red;
      case 'medium': return Colors.dark.amber;
      default: return Colors.dark.cyan;
    }
  };

  const getPriorityBg = (priority: string) => {
    switch (priority) {
      case 'high': return Colors.dark.redLight;
      case 'medium': return Colors.dark.amberLight;
      default: return Colors.dark.cyanLight;
    }
  };

  const getTypeIcon = (type: string): any => {
    switch (type) {
      case 'revision': return 'book-outline';
      case 'practice': return 'pencil-outline';
      case 'reading': return 'reader-outline';
      default: return 'school-outline';
    }
  };

  // Check if selected date is an exam day
  const selectedDateExam = selectedDate ? exams.find(ex => ex.date === selectedDate) : null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>

      {/* Calendar Card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Study Calendar</Text>
        <Text style={styles.cardHint}>Tap any date to see your AI study tasks</Text>
        <Calendar
          onDayPress={handleDayPress}
          theme={{
            backgroundColor: Colors.dark.surface,
            calendarBackground: Colors.dark.surface,
            textSectionTitleColor: Colors.dark.textSecondary,
            selectedDayBackgroundColor: Colors.dark.primary,
            selectedDayTextColor: '#ffffff',
            todayTextColor: Colors.dark.primary,
            dayTextColor: Colors.dark.text,
            textDisabledColor: Colors.dark.textMuted,
            dotColor: Colors.dark.primary,
            selectedDotColor: '#ffffff',
            arrowColor: Colors.dark.primary,
            disabledArrowColor: '#d9e1e8',
            monthTextColor: Colors.dark.text,
            indicatorColor: Colors.dark.primary,
            textDayFontWeight: '500',
            textMonthFontWeight: 'bold',
            textDayHeaderFontWeight: '500',
            textDayFontSize: 14,
            textMonthFontSize: 15,
            textDayHeaderFontSize: 11
          }}
          markedDates={markedDates}
          markingType={'custom'}
        />
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: Colors.dark.red }]} />
            <Text style={styles.legendText}>Exam Day</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: Colors.dark.green }]} />
            <Text style={styles.legendText}>Study Tasks Scheduled</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: Colors.dark.primary }]} />
            <Text style={styles.legendText}>Selected Day</Text>
          </View>
        </View>
      </View>

      {/* Selected Date Task Panel */}
      {selectedDate && (
        <View style={styles.card}>
          <View style={styles.selectedDateHeader}>
            <View>
              <Text style={styles.selectedDateLabel}>
                {new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
              </Text>
              {selectedDateExam && (
                <View style={styles.examDayBadge}>
                  <Ionicons name="alert-circle" size={12} color={Colors.dark.red} />
                  <Text style={styles.examDayBadgeText}>📝 {selectedDateExam.title} — Exam Day</Text>
                </View>
              )}
            </View>
            <TouchableOpacity
              style={styles.closeDateBtn}
              onPress={() => {
                setSelectedDate(null);
                setSelectedDateTasks([]);
              }}
            >
              <Ionicons name="close" size={18} color={Colors.dark.textMuted} />
            </TouchableOpacity>
          </View>

          {selectedDateTasks.length === 0 ? (
            <View style={styles.noTasksContainer}>
              <Ionicons name="calendar-outline" size={36} color={Colors.dark.textMuted} />
              <Text style={styles.noTasksText}>
                {selectedDateExam
                  ? 'This is your exam day! Review your weakest topics and rest well the night before.'
                  : 'No study tasks scheduled for this date. Generate an AI Study Plan below to fill your calendar.'}
              </Text>
            </View>
          ) : (
            <View style={styles.dayTasksList}>
              <Text style={styles.dayTasksCount}>{selectedDateTasks.length} task{selectedDateTasks.length > 1 ? 's' : ''} scheduled</Text>
              {selectedDateTasks.map((task, idx) => (
                <View key={idx} style={styles.dayTaskItem}>
                  <View style={[styles.dayTaskTypeIcon, { backgroundColor: getPriorityBg(task.priority) }]}>
                    <Ionicons name={getTypeIcon(task.type)} size={16} color={getPriorityColor(task.priority)} />
                  </View>
                  <View style={styles.dayTaskContent}>
                    <Text style={styles.dayTaskSubject}>{task.subject}</Text>
                    <Text style={styles.dayTaskTopic}>{task.topic}</Text>
                    <View style={styles.dayTaskMeta}>
                      <View style={styles.dayTaskMetaChip}>
                        <Ionicons name="time-outline" size={11} color={Colors.dark.textMuted} />
                        <Text style={styles.dayTaskMetaText}>{task.durationMin} min</Text>
                      </View>
                      <View style={styles.dayTaskMetaChip}>
                        <Ionicons name="layers-outline" size={11} color={Colors.dark.textMuted} />
                        <Text style={styles.dayTaskMetaText}>{task.type}</Text>
                      </View>
                    </View>
                  </View>
                  <View style={[styles.dayTaskPriorityDot, { backgroundColor: getPriorityColor(task.priority) }]} />
                </View>
              ))}
            </View>
          )}
        </View>
      )}

      {/* Pomodoro Timer Card */}
      <View style={[styles.card, styles.pomodoroCard]}>
        <Text style={[styles.cardTitle, { color: '#fff' }]}>
          {isBreak ? '☕ Rest Break Timer' : '⏱️ Focus Pomodoro'}
        </Text>
        <Text style={styles.timerDisplay}>{formatTimerValue()}</Text>
        <View style={styles.timerActions}>
          <TouchableOpacity style={styles.timerBtn} onPress={handleStartStopTimer} id="pomodoro-toggle-btn">
            <Ionicons name={isTimerRunning ? 'pause' : 'play'} size={24} color="#fff" />
            <Text style={styles.timerBtnText}>{isTimerRunning ? 'Pause' : 'Start'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.timerBtn, styles.timerBtnReset]} onPress={handleResetTimer} id="pomodoro-reset-btn">
            <Ionicons name="refresh" size={24} color={Colors.dark.textSecondary} />
            <Text style={[styles.timerBtnText, { color: Colors.dark.textSecondary }]}>Reset</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* AI Study Planner Creation */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Plan with AI Companion</Text>
        <Text style={styles.cardDesc}>Input your upcoming exam details and Claude will automatically write a day-by-day revision checklist.</Text>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Exam / Goal Title</Text>
          <TextInput
            style={styles.input}
            placeholder="HSC Physics Paper 1"
            placeholderTextColor={Colors.dark.textMuted}
            value={examNameInput}
            onChangeText={setExamNameInput}
            id="exam-name-input"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Exam Date (YYYY-MM-DD)</Text>
          <TextInput
            style={styles.input}
            placeholder={`${new Date().getFullYear()}-08-15`}
            placeholderTextColor={Colors.dark.textMuted}
            value={examDateInput}
            onChangeText={setExamDateInput}
            id="exam-date-input"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Daily Study Limit (Hours)</Text>
          <TextInput
            style={styles.input}
            placeholder="2"
            placeholderTextColor={Colors.dark.textMuted}
            value={planningHours}
            onChangeText={setPlanningHours}
            keyboardType="number-pad"
            id="hours-input"
          />
        </View>

        <TouchableOpacity
          style={styles.submitBtn}
          onPress={handleGenerateStudyPlan}
          disabled={loadingPlan}
          id="generate-plan-btn"
        >
          {loadingPlan ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="sparkles" size={18} color="#fff" style={{ marginRight: 8 }} />
              <Text style={styles.submitBtnText}>Generate Daily Study Plan</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Upcoming Exams list */}
      {exams.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Upcoming Exams</Text>
          {exams.map((ex) => {
            const diffTime = new Date(ex.date).getTime() - new Date().getTime();
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            return (
              <TouchableOpacity
                key={ex.id}
                style={styles.examListItem}
                onPress={() => handleDayPress({ dateString: ex.date })}
              >
                <View style={styles.examListIconContainer}>
                  <Ionicons name="school" size={20} color={Colors.dark.red} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.examListTitle}>{ex.title}</Text>
                  <Text style={styles.examListDate}>{ex.date}</Text>
                </View>
                <View style={[styles.examCountdownBadge, diffDays <= 7 && { backgroundColor: Colors.dark.redLight }]}>
                  <Text style={[styles.examCountdownText, diffDays <= 7 && { color: Colors.dark.red }]}>
                    {diffDays > 0 ? `${diffDays}d left` : 'Today!'}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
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
    marginBottom: 4,
  },
  cardHint: {
    fontSize: 11,
    color: Colors.dark.textMuted,
    marginBottom: 14,
    fontStyle: 'italic',
  },
  cardDesc: {
    fontSize: 12,
    color: Colors.dark.textSecondary,
    lineHeight: 17,
    marginBottom: 16,
  },
  legend: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 14,
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 6,
  },
  legendText: {
    fontSize: 10,
    color: Colors.dark.textSecondary,
  },

  // Selected Date panel
  selectedDateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  selectedDateLabel: {
    fontSize: 15,
    fontWeight: 'bold',
    color: Colors.dark.text,
  },
  examDayBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  examDayBadgeText: {
    color: Colors.dark.red,
    fontSize: 12,
    fontWeight: '600',
  },
  closeDateBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.dark.surfaceSecondary,
    borderWidth: 1,
    borderColor: Colors.dark.borderSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noTasksContainer: {
    alignItems: 'center',
    paddingVertical: 20,
    gap: 10,
  },
  noTasksText: {
    fontSize: 13,
    color: Colors.dark.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  dayTasksList: {
    gap: 10,
  },
  dayTasksCount: {
    fontSize: 11,
    color: Colors.dark.textMuted,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  dayTaskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.dark.surfaceSecondary,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.dark.borderSecondary,
    gap: 12,
  },
  dayTaskTypeIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayTaskContent: {
    flex: 1,
  },
  dayTaskSubject: {
    fontSize: 13,
    fontWeight: 'bold',
    color: Colors.dark.primary,
  },
  dayTaskTopic: {
    fontSize: 13,
    color: Colors.dark.text,
    marginTop: 2,
  },
  dayTaskMeta: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  dayTaskMetaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  dayTaskMetaText: {
    fontSize: 10,
    color: Colors.dark.textMuted,
    fontWeight: '500',
  },
  dayTaskPriorityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },

  // Pomodoro
  pomodoroCard: {
    backgroundColor: Colors.dark.primary,
    borderColor: Colors.dark.primary,
    alignItems: 'center',
    paddingVertical: 24,
  },
  timerDisplay: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#fff',
    marginVertical: 12,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  timerActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  timerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 24,
    gap: 8,
  },
  timerBtnReset: {
    backgroundColor: 'rgba(7, 11, 20, 0.4)',
  },
  timerBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },

  // AI Planner form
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
  submitBtn: {
    backgroundColor: Colors.dark.primary,
    borderRadius: 8,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  submitBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },

  // Upcoming Exams list
  examListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.dark.borderSecondary,
  },
  examListIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.dark.redLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  examListTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Colors.dark.text,
  },
  examListDate: {
    fontSize: 11,
    color: Colors.dark.textSecondary,
    marginTop: 2,
  },
  examCountdownBadge: {
    backgroundColor: Colors.dark.surfaceSecondary,
    borderRadius: 20,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: Colors.dark.borderSecondary,
  },
  examCountdownText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: Colors.dark.textSecondary,
  },
});
