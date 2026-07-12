import React, { useState, useEffect } from 'react';
import {
  StyleSheet, Text, View, ScrollView, TouchableOpacity,
  ActivityIndicator, RefreshControl, Platform, Modal,
  TextInput, Pressable, Alert
} from 'react-native';
import { useSelector } from 'react-redux';
import { RootState } from '../../store';
import apiClient from '../../hooks/api';
import Colors from '../../constants/colors';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

interface Task {
  _id: string;
  title: string;
  subject: string;
  isCompleted: boolean;
  priority: 'high' | 'medium' | 'low';
}

interface StatsReport {
  streak: number;
  totalHours: number;
  avgAccuracy: number;
  totalQuizzes: number;
}

interface ExamEvent {
  title: string;
  date: string;
}

type Priority = 'high' | 'medium' | 'low';

export default function Home() {
  const user = useSelector((state: RootState) => state.auth.user);
  const router = useRouter();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [stats, setStats] = useState<StatsReport>({ streak: 0, totalHours: 0, avgAccuracy: 0, totalQuizzes: 0 });
  const [countdown, setCountdown] = useState<number | null>(null);
  const [nearestExam, setNearestExam] = useState<ExamEvent | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Add Task Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskSubject, setNewTaskSubject] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<Priority>('medium');
  const [addingTask, setAddingTask] = useState(false);

  const fetchData = async () => {
    try {
      // 1. Fetch tasks
      const tasksRes = await apiClient.get('/tasks');
      setTasks(tasksRes.data);

      // 2. Fetch stats
      const statsRes = await apiClient.get('/progress/stats');
      setStats(statsRes.data);

      // 3. Fetch calendar for exams countdown
      const plannerRes = await apiClient.get('/planner/calendar');
      const examsList = plannerRes.data.exams || [];
      if (examsList.length > 0) {
        // Sort exams by date ascending
        const sorted = [...examsList].sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());
        const nearest = sorted[0];
        setNearestExam(nearest);

        const diffTime = new Date(nearest.date).getTime() - new Date().getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        setCountdown(diffDays > 0 ? diffDays : 0);
      } else {
        setCountdown(null);
        setNearestExam(null);
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const handleToggleTask = async (taskId: string, currentStatus: boolean) => {
    try {
      const updatedTasks = tasks.map(t => t._id === taskId ? { ...t, isCompleted: !currentStatus } : t);
      setTasks(updatedTasks);

      await apiClient.put(`/tasks/${taskId}`, { isCompleted: !currentStatus });
      // Reload stats for updated study streak
      const statsRes = await apiClient.get('/progress/stats');
      setStats(statsRes.data);
    } catch (error) {
      console.error('Error toggling task completion:', error);
    }
  };

  const handleDeleteTask = (taskId: string, taskTitle: string) => {
    Alert.alert(
      'Delete Task',
      `Remove "${taskTitle}" from your task list?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setTasks(prev => prev.filter(t => t._id !== taskId));
              await apiClient.delete(`/tasks/${taskId}`);
            } catch (error) {
              console.error('Error deleting task:', error);
              fetchData(); // revert on error
            }
          }
        }
      ]
    );
  };

  const handleAddTask = async () => {
    if (!newTaskTitle.trim()) {
      Alert.alert('Missing Title', 'Please enter a task title.');
      return;
    }
    setAddingTask(true);
    try {
      const res = await apiClient.post('/tasks', {
        title: newTaskTitle.trim(),
        subject: newTaskSubject.trim() || 'General',
        priority: newTaskPriority,
        type: 'revision'
      });
      setTasks(prev => [...prev, res.data]);
      // Reset form
      setNewTaskTitle('');
      setNewTaskSubject('');
      setNewTaskPriority('medium');
      setShowAddModal(false);
    } catch (error) {
      console.error('Error creating task:', error);
      Alert.alert('Error', 'Failed to create task. Please try again.');
    } finally {
      setAddingTask(false);
    }
  };

  const completedCount = tasks.filter(t => t.isCompleted).length;
  const progressRatio = tasks.length > 0 ? completedCount / tasks.length : 0;

  if (loading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={Colors.dark.primary} />
      </View>
    );
  }

  return (
    <>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.dark.primary} />
        }
      >
        {/* Welcome Banner */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Salam, {user?.name || 'Student'} 👋</Text>
            <Text style={styles.subtext}>Ready for today's study goals?</Text>
          </View>
          <View style={styles.streakBadge}>
            <Ionicons name="flame" size={18} color={Colors.dark.amber} />
            <Text style={styles.streakText}>{stats.streak} Days</Text>
          </View>
        </View>

        {/* Progress Cards Row */}
        <View style={styles.grid}>
          <View style={[styles.card, styles.halfCard]}>
            <Text style={styles.cardLabel}>HOURS STUDIED</Text>
            <Text style={styles.cardValue}>{stats.totalHours}h</Text>
            <Ionicons name="time" size={24} color={Colors.dark.primary} style={styles.cardIcon} />
          </View>

          <View style={[styles.card, styles.halfCard]}>
            <Text style={styles.cardLabel}>QUIZ ACCURACY</Text>
            <Text style={styles.cardValue}>{stats.avgAccuracy}%</Text>
            <Ionicons name="checkmark-circle" size={24} color={Colors.dark.green} style={styles.cardIcon} />
          </View>
        </View>

        {/* Countdown Card */}
        {countdown !== null && nearestExam && (
          <View style={[styles.card, styles.alertCard]}>
            <View style={styles.alertContent}>
              <Ionicons name="hourglass-outline" size={32} color={Colors.dark.pink} />
              <View style={{ marginLeft: 16, flex: 1 }}>
                <Text style={styles.alertTitle}>{nearestExam.title} Countdown</Text>
                <Text style={styles.alertDesc}>{countdown} days remaining until exam ({nearestExam.date})</Text>
              </View>
            </View>
            <View style={styles.countdownBadge}>
              <Text style={styles.countdownNumber}>{countdown}</Text>
              <Text style={styles.countdownUnit}>Days</Text>
            </View>
          </View>
        )}

        {/* Daily Progress Tracker */}
        <View style={styles.card}>
          <View style={styles.sectionTitleRow}>
            <Text style={styles.sectionTitle}>Daily Checklist Progress</Text>
            <TouchableOpacity
              style={styles.addTaskBtn}
              onPress={() => setShowAddModal(true)}
              id="add-task-btn"
            >
              <Ionicons name="add" size={16} color={Colors.dark.primary} />
              <Text style={styles.addTaskBtnText}>Add Task</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.progressRow}>
            <View style={styles.progressBarBg}>
              <View style={[styles.progressBarFill, { width: `${progressRatio * 100}%` as any }]} />
            </View>
            <Text style={styles.progressPercent}>{Math.round(progressRatio * 100)}%</Text>
          </View>
          <Text style={styles.progressCount}>{completedCount} of {tasks.length} tasks completed</Text>

          <View style={styles.taskList}>
            {tasks.length === 0 ? (
              <View style={styles.emptyTaskContainer}>
                <Ionicons name="clipboard-outline" size={40} color={Colors.dark.textMuted} />
                <Text style={styles.emptyText}>No tasks yet! Tap "Add Task" or go to the Planner to generate an AI Study Plan.</Text>
                <TouchableOpacity style={styles.emptyAddBtn} onPress={() => setShowAddModal(true)}>
                  <Ionicons name="add-circle" size={18} color={Colors.dark.primary} />
                  <Text style={styles.emptyAddBtnText}>Add First Task</Text>
                </TouchableOpacity>
              </View>
            ) : (
              tasks.map(task => (
                <View key={task._id} style={styles.taskItemRow}>
                  <TouchableOpacity
                    style={styles.taskItem}
                    onPress={() => handleToggleTask(task._id, task.isCompleted)}
                  >
                    <View style={[
                      styles.checkbox,
                      task.isCompleted && styles.checkboxChecked
                    ]}>
                      {task.isCompleted && <Ionicons name="checkmark" size={14} color="#fff" />}
                    </View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={[
                        styles.taskTitle,
                        task.isCompleted && styles.taskCompleted
                      ]}>
                        {task.title}
                      </Text>
                      {task.subject && (
                        <Text style={styles.taskSubject}>{task.subject}</Text>
                      )}
                    </View>
                    <View style={[
                      styles.priorityTag,
                      task.priority === 'high' ? styles.tagHigh : task.priority === 'medium' ? styles.tagMedium : styles.tagLow
                    ]}>
                      <Text style={styles.tagText}>{task.priority}</Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.deleteTaskBtn}
                    onPress={() => handleDeleteTask(task._id, task.title)}
                    id={`delete-task-${task._id}`}
                  >
                    <Ionicons name="trash-outline" size={16} color={Colors.dark.textMuted} />
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
        </View>

        {/* AI Insights & Quick Actions */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>AI Learning Tutor Recommendation</Text>
          <View style={styles.aiInsightBox}>
            <Ionicons name="sparkles" size={20} color={Colors.dark.primary} />
            <Text style={styles.aiInsightText}>
              {stats.avgAccuracy < 60 && stats.totalQuizzes > 0
                ? "Your quiz score is below average. Try creating short mock quizzes on your weaker subjects in the AI Tools Hub."
                : "Excellent streak! Use the Smart Scan OCR tool to quickly extract concepts from your textbooks and run spaced-repetition cards."}
            </Text>
          </View>

          <View style={styles.quickActions}>
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: Colors.dark.primaryGlow }]}
              onPress={() => router.push('/ai-tools/chat')}
              id="quick-ask-ai-btn"
            >
              <Ionicons name="chatbubble-ellipses" size={20} color={Colors.dark.primary} />
              <Text style={[styles.actionBtnText, { color: Colors.dark.primary }]}>Ask AI Tutor</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: Colors.dark.cyanLight }]}
              onPress={() => router.push('/(tabs)/scan')}
              id="quick-ocr-btn"
            >
              <Ionicons name="camera" size={20} color={Colors.dark.cyan} />
              <Text style={[styles.actionBtnText, { color: Colors.dark.cyan }]}>OCR Scan</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Add Task Modal */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowAddModal(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowAddModal(false)}>
          <Pressable style={styles.modalSheet} onPress={e => e.stopPropagation()}>
            {/* Handle bar */}
            <View style={styles.modalHandle} />

            <Text style={styles.modalTitle}>Add New Task</Text>
            <Text style={styles.modalSubtitle}>Create a custom study task for your checklist</Text>

            <View style={styles.modalInputGroup}>
              <Text style={styles.modalLabel}>TASK TITLE *</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g. Revise Chapter 4 — Electricity"
                placeholderTextColor={Colors.dark.textMuted}
                value={newTaskTitle}
                onChangeText={setNewTaskTitle}
                autoFocus
              />
            </View>

            <View style={styles.modalInputGroup}>
              <Text style={styles.modalLabel}>SUBJECT (Optional)</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g. Physics, Chemistry, Math"
                placeholderTextColor={Colors.dark.textMuted}
                value={newTaskSubject}
                onChangeText={setNewTaskSubject}
              />
            </View>

            <View style={styles.modalInputGroup}>
              <Text style={styles.modalLabel}>PRIORITY</Text>
              <View style={styles.prioritySelector}>
                {(['high', 'medium', 'low'] as Priority[]).map(p => (
                  <TouchableOpacity
                    key={p}
                    style={[
                      styles.priorityOption,
                      newTaskPriority === p && styles.priorityOptionSelected,
                      p === 'high' && newTaskPriority === p && { borderColor: Colors.dark.red, backgroundColor: Colors.dark.redLight },
                      p === 'medium' && newTaskPriority === p && { borderColor: Colors.dark.amber, backgroundColor: Colors.dark.amberLight },
                      p === 'low' && newTaskPriority === p && { borderColor: Colors.dark.cyan, backgroundColor: Colors.dark.cyanLight },
                    ]}
                    onPress={() => setNewTaskPriority(p)}
                    id={`priority-${p}`}
                  >
                    <Text style={[
                      styles.priorityOptionText,
                      p === 'high' && newTaskPriority === p && { color: Colors.dark.red },
                      p === 'medium' && newTaskPriority === p && { color: Colors.dark.amber },
                      p === 'low' && newTaskPriority === p && { color: Colors.dark.cyan },
                    ]}>
                      {p === 'high' ? '🔴 High' : p === 'medium' ? '🟡 Medium' : '🔵 Low'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowAddModal(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmBtn, (!newTaskTitle.trim() || addingTask) && styles.confirmBtnDisabled]}
                onPress={handleAddTask}
                disabled={!newTaskTitle.trim() || addingTask}
                id="confirm-add-task-btn"
              >
                {addingTask ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Ionicons name="add-circle" size={18} color="#fff" style={{ marginRight: 6 }} />
                    <Text style={styles.confirmBtnText}>Add Task</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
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
  loaderContainer: {
    flex: 1,
    backgroundColor: Colors.dark.bg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  greeting: {
    fontSize: 22,
    fontWeight: 'bold',
    color: Colors.dark.text,
  },
  subtext: {
    fontSize: 13,
    color: Colors.dark.textSecondary,
    marginTop: 4,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  streakText: {
    color: Colors.dark.text,
    fontSize: 13,
    fontWeight: 'bold',
    marginLeft: 6,
  },
  grid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  card: {
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.borderSecondary,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  halfCard: {
    flex: 1,
    position: 'relative',
    height: 90,
  },
  cardLabel: {
    fontSize: 10,
    color: Colors.dark.textMuted,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  cardValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.dark.text,
    marginTop: 8,
  },
  cardIcon: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    opacity: 0.8,
  },
  alertCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderColor: 'rgba(236, 72, 153, 0.3)',
    backgroundColor: 'rgba(236, 72, 153, 0.05)',
  },
  alertContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  alertTitle: {
    color: Colors.dark.text,
    fontWeight: 'bold',
    fontSize: 15,
  },
  alertDesc: {
    color: Colors.dark.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },
  countdownBadge: {
    backgroundColor: Colors.dark.pink,
    borderRadius: 10,
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
    width: 60,
    height: 54,
  },
  countdownNumber: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 18,
  },
  countdownUnit: {
    color: '#fff',
    fontSize: 9,
    textTransform: 'uppercase',
  },
  sectionTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.dark.text,
  },
  addTaskBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.dark.primaryGlow,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    borderRadius: 20,
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  addTaskBtnText: {
    color: Colors.dark.primary,
    fontSize: 12,
    fontWeight: 'bold',
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressBarBg: {
    flex: 1,
    height: 8,
    backgroundColor: Colors.dark.surfaceSecondary,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: Colors.dark.primary,
  },
  progressPercent: {
    color: Colors.dark.text,
    fontWeight: 'bold',
    fontSize: 13,
    marginLeft: 12,
  },
  progressCount: {
    fontSize: 12,
    color: Colors.dark.textMuted,
    marginBottom: 16,
  },
  taskList: {
    gap: 10,
  },
  taskItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  taskItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.dark.surfaceSecondary,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.dark.borderSecondary,
  },
  deleteTaskBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: Colors.dark.surfaceSecondary,
    borderWidth: 1,
    borderColor: Colors.dark.borderSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: Colors.dark.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: Colors.dark.primary,
  },
  taskTitle: {
    color: Colors.dark.text,
    fontSize: 14,
    fontWeight: '500',
  },
  taskCompleted: {
    textDecorationLine: 'line-through',
    color: Colors.dark.textMuted,
  },
  taskSubject: {
    fontSize: 11,
    color: Colors.dark.primary,
    marginTop: 2,
    fontWeight: '600',
  },
  priorityTag: {
    borderRadius: 10,
    paddingVertical: 2,
    paddingHorizontal: 8,
  },
  tagHigh: {
    backgroundColor: Colors.dark.redLight,
  },
  tagMedium: {
    backgroundColor: Colors.dark.amberLight,
  },
  tagLow: {
    backgroundColor: Colors.dark.cyanLight,
  },
  tagText: {
    fontSize: 9,
    fontWeight: 'bold',
    color: Colors.dark.text,
    textTransform: 'uppercase',
  },
  emptyTaskContainer: {
    alignItems: 'center',
    paddingVertical: 20,
    gap: 8,
  },
  emptyText: {
    fontSize: 13,
    color: Colors.dark.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  emptyAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.dark.primaryGlow,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginTop: 8,
  },
  emptyAddBtnText: {
    color: Colors.dark.primary,
    fontSize: 13,
    fontWeight: 'bold',
  },
  aiInsightBox: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: Colors.dark.surfaceSecondary,
    borderWidth: 1,
    borderColor: Colors.dark.borderSecondary,
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
  },
  aiInsightText: {
    flex: 1,
    color: Colors.dark.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  quickActions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 8,
  },
  actionBtnText: {
    fontSize: 13,
    fontWeight: 'bold',
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: Colors.dark.bgSecondary,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 28,
    borderTopWidth: 1,
    borderTopColor: Colors.dark.border,
  },
  modalHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.dark.border,
    alignSelf: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.dark.text,
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: 13,
    color: Colors.dark.textSecondary,
    marginBottom: 24,
  },
  modalInputGroup: {
    marginBottom: 18,
  },
  modalLabel: {
    fontSize: 10,
    color: Colors.dark.textSecondary,
    fontWeight: 'bold',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  modalInput: {
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.borderSecondary,
    borderRadius: 10,
    padding: 13,
    color: Colors.dark.text,
    fontSize: 14,
  },
  prioritySelector: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityOption: {
    flex: 1,
    backgroundColor: Colors.dark.surface,
    borderWidth: 1.5,
    borderColor: Colors.dark.borderSecondary,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  priorityOptionSelected: {
    borderWidth: 1.5,
  },
  priorityOptionText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: Colors.dark.textSecondary,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.borderSecondary,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  cancelBtnText: {
    color: Colors.dark.textSecondary,
    fontWeight: 'bold',
    fontSize: 14,
  },
  confirmBtn: {
    flex: 2,
    backgroundColor: Colors.dark.primary,
    borderRadius: 10,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnDisabled: {
    opacity: 0.5,
  },
  confirmBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
});
