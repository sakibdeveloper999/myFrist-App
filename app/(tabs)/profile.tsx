import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Alert, Platform } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { logout, updateUserProfile, RootState } from '../../store';
import apiClient from '../../hooks/api';
import Colors from '../../constants/colors';
import { Ionicons } from '@expo/vector-icons';

interface WeeklyDay {
  day: string;
  minutes: number;
  hours: number;
}

interface StatsReport {
  streak: number;
  totalHours: number;
  avgAccuracy: number;
  totalQuizzes: number;
  weeklyData: WeeklyDay[];
}

export default function Profile() {
  const { user } = useSelector((state: RootState) => state.auth);
  const dispatch = useDispatch();

  const [stats, setStats] = useState<StatsReport | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Settings edit states
  const [editName, setEditName] = useState(user?.name || '');
  const [editGoalHours, setEditGoalHours] = useState(user?.studyGoalHours.toString() || '2');
  const [preferredLang, setPreferredLang] = useState<'en' | 'bn'>(user?.preferredLang || 'en');
  const [savingSettings, setSavingSettings] = useState(false);

  const fetchProfileStats = async () => {
    try {
      const statsRes = await apiClient.get('/progress/stats');
      setStats(statsRes.data);
    } catch (e) {
      console.error('Failed to fetch statistics:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfileStats();
  }, []);

  const handleUpdateSettings = async () => {
    setSavingSettings(true);
    try {
      const hours = parseInt(editGoalHours, 10);
      const res = await apiClient.put('/auth/profile', {
        name: editName,
        studyGoalHours: isNaN(hours) ? 2 : hours,
        preferredLang
      });

      dispatch(updateUserProfile({
        id: res.data.id,
        name: res.data.name,
        email: res.data.email,
        class: res.data.class,
        subjects: res.data.subjects,
        streak: res.data.streak,
        studyGoalHours: res.data.studyGoalHours,
        preferredLang: res.data.preferredLang
      }));

      Alert.alert('Settings Updated', 'Your profile details have been saved.');
    } catch (e) {
      console.error('Failed to update settings:', e);
      Alert.alert('Update Failed', 'Server error saving settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', style: 'destructive', onPress: () => dispatch(logout()) }
      ]
    );
  };

  if (loading || !stats) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={Colors.dark.primary} />
      </View>
    );
  }

  // Find max hours for bar chart scaling
  const maxHours = Math.max(...stats.weeklyData.map(d => d.hours), 1);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Student Details Card */}
      <View style={styles.card}>
        <View style={styles.avatarRow}>
          <View style={styles.avatarPlaceholder}>
            <Text style={styles.avatarText}>{user?.name[0].toUpperCase()}</Text>
          </View>
          <View style={{ marginLeft: 16 }}>
            <Text style={styles.profileName}>{user?.name}</Text>
            <Text style={styles.profileClass}>Class: {user?.class} Student</Text>
            <Text style={styles.profileEmail}>{user?.email}</Text>
          </View>
        </View>
      </View>

      {/* Analytics Weekly Bar Chart */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Weekly Study Hours</Text>
        <View style={styles.chartContainer}>
          {stats.weeklyData.map((d, index) => {
            const barHeightPercent = (d.hours / maxHours) * 100;
            return (
              <View key={index} style={styles.chartBarColumn}>
                <Text style={styles.barLabel}>{d.hours}h</Text>
                <View style={styles.barTrack}>
                  <View style={[styles.barFill, { height: `${barHeightPercent}%` }]} />
                </View>
                <Text style={styles.dayLabel}>{d.day}</Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* Profile Settings Form */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Edit Profile Settings</Text>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Display Name</Text>
          <TextInput
            style={styles.input}
            value={editName}
            onChangeText={setEditName}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Daily Target (Hours)</Text>
          <TextInput
            style={styles.input}
            value={editGoalHours}
            onChangeText={setEditGoalHours}
            keyboardType="number-pad"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Preferred Language</Text>
          <View style={styles.langSelector}>
            <TouchableOpacity
              style={[styles.langOption, preferredLang === 'en' && styles.langSelected]}
              onPress={() => setPreferredLang('en')}
            >
              <Text style={[styles.langText, preferredLang === 'en' && styles.langTextSelected]}>English</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.langOption, preferredLang === 'bn' && styles.langSelected]}
              onPress={() => setPreferredLang('bn')}
            >
              <Text style={[styles.langText, preferredLang === 'bn' && styles.langTextSelected]}>বাংলা (Bangla)</Text>
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity 
          style={styles.saveBtn} 
          onPress={handleUpdateSettings}
          disabled={savingSettings}
        >
          {savingSettings ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.saveBtnText}>Save Settings</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Logout button */}
      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={20} color={Colors.dark.red} />
        <Text style={styles.logoutBtnText}>Log Out Account</Text>
      </TouchableOpacity>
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
  loaderContainer: {
    flex: 1,
    backgroundColor: Colors.dark.bg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.borderSecondary,
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.dark.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  profileName: {
    color: Colors.dark.text,
    fontSize: 18,
    fontWeight: 'bold',
  },
  profileClass: {
    color: Colors.dark.primary,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  profileEmail: {
    color: Colors.dark.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: Colors.dark.text,
    marginBottom: 16,
  },
  chartContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 160,
    paddingTop: 20,
    paddingHorizontal: 8,
  },
  chartBarColumn: {
    alignItems: 'center',
    flex: 1,
  },
  barLabel: {
    color: Colors.dark.textSecondary,
    fontSize: 10,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  barTrack: {
    width: 14,
    height: 100,
    backgroundColor: Colors.dark.surfaceSecondary,
    borderRadius: 8,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    backgroundColor: Colors.dark.primary,
    borderRadius: 8,
  },
  dayLabel: {
    color: Colors.dark.textMuted,
    fontSize: 11,
    marginTop: 8,
    fontWeight: '500',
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
  langSelector: {
    flexDirection: 'row',
    gap: 8,
  },
  langOption: {
    flex: 1,
    backgroundColor: Colors.dark.surfaceSecondary,
    borderWidth: 1,
    borderColor: Colors.dark.borderSecondary,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  langSelected: {
    borderColor: Colors.dark.primary,
    backgroundColor: Colors.dark.primaryGlow,
  },
  langText: {
    color: Colors.dark.textSecondary,
    fontWeight: 'bold',
  },
  langTextSelected: {
    color: Colors.dark.text,
  },
  saveBtn: {
    backgroundColor: Colors.dark.primary,
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    marginTop: 10,
  },
  saveBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  logoutBtn: {
    flexDirection: 'row',
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.redLight,
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoutBtnText: {
    color: Colors.dark.red,
    fontWeight: 'bold',
    fontSize: 14,
  },
});
