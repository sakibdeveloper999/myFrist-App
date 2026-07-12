import React from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, Platform } from 'react-native';
import Colors from '../../constants/colors';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

interface ToolCard {
  title: string;
  desc: string;
  icon: keyof typeof Ionicons.mappings | string;
  route: string;
  color: string;
  bgColor: string;
}

export default function AiTools() {
  const router = useRouter();

  const tools: ToolCard[] = [
    {
      title: 'Ask AI Tutor',
      desc: 'Chat with your supportive study companion for SSC/HSC exam help.',
      icon: 'chatbubble-ellipses',
      route: '/ai-tools/chat',
      color: Colors.dark.primary,
      bgColor: Colors.dark.primaryGlow
    },
    {
      title: 'Math Solver',
      desc: 'Input algebraic or arithmetic equations and get step-by-step workouts.',
      icon: 'calculator',
      route: '/ai-tools/math',
      color: Colors.dark.green,
      bgColor: Colors.dark.greenLight
    },
    {
      title: 'Quiz Maker',
      desc: 'Generate interactive multiple choice questions to drill your knowledge.',
      icon: 'checkbox',
      route: '/ai-tools/quiz',
      color: Colors.dark.pink,
      bgColor: Colors.dark.pinkLight
    },
    {
      title: 'Flashcards',
      desc: 'Spaced repetition flashcards running the SuperMemo-2 algorithm.',
      icon: 'albums',
      route: '/ai-tools/flashcards',
      color: Colors.dark.purple,
      bgColor: Colors.dark.purpleLight
    },
    {
      title: 'AI Translator',
      desc: 'Translate phrases and academic text between English and Bangla.',
      icon: 'language',
      route: '/ai-tools/translator',
      color: Colors.dark.cyan,
      bgColor: Colors.dark.cyanLight
    },
    {
      title: 'OCR scan',
      desc: 'Extract text from textbooks via Claude Vision for summaries & quizzes.',
      icon: 'camera',
      route: '/(tabs)/scan',
      color: Colors.dark.amber,
      bgColor: Colors.dark.amberLight
    }
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.headerTitle}>Study Helper AI Hub</Text>
      <Text style={styles.headerSubtitle}>Select a tool to start practicing and learning</Text>

      <View style={styles.grid}>
        {tools.map((tool, index) => (
          <TouchableOpacity
            key={index}
            style={[styles.card, { borderColor: tool.color }]}
            onPress={() => router.push(tool.route as any)}
          >
            <View style={[styles.iconContainer, { backgroundColor: tool.bgColor }]}>
              <Ionicons name={tool.icon as any} size={24} color={tool.color} />
            </View>
            <Text style={styles.cardTitle}>{tool.title}</Text>
            <Text style={styles.cardDesc}>{tool.desc}</Text>
            <View style={styles.cardArrow}>
              <Ionicons name="arrow-forward" size={16} color={tool.color} />
            </View>
          </TouchableOpacity>
        ))}
      </View>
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
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.dark.text,
    marginTop: 8,
  },
  headerSubtitle: {
    fontSize: 13,
    color: Colors.dark.textSecondary,
    marginTop: 4,
    marginBottom: 24,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  card: {
    backgroundColor: Colors.dark.surface,
    borderWidth: 1.5,
    borderRadius: 16,
    padding: 16,
    width: Platform.OS === 'web' ? '31%' : '48%',
    minWidth: 150,
    height: 190,
    justifyContent: 'space-between',
    position: 'relative',
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: Colors.dark.text,
    marginTop: 12,
  },
  cardDesc: {
    fontSize: 11,
    color: Colors.dark.textSecondary,
    lineHeight: 15,
    marginTop: 6,
    flex: 1,
  },
  cardArrow: {
    alignSelf: 'flex-end',
    marginTop: 8,
  },
});
