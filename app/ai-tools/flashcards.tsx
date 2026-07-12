import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Animated } from 'react-native';
import Colors from '../../constants/colors';
import { Ionicons } from '@expo/vector-icons';
import apiClient from '../../hooks/api';

interface Flashcard {
  _id: string;
  front: string;
  back: string;
  subject: string;
  topic: string;
}

export default function FlashcardsReview() {
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [savingReview, setSavingReview] = useState(false);

  // Animated values for card flip transition
  const flipAnimation = useRef(new Animated.Value(0)).current;

  const fetchDueCards = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get('/flashcards/due');
      setCards(response.data);
      setCurrentIdx(0);
      setIsFlipped(false);
      flipAnimation.setValue(0);
    } catch (e) {
      console.error('Failed to fetch due flashcards:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDueCards();
  }, []);

  const handleFlip = () => {
    const toValue = isFlipped ? 0 : 180;
    setIsFlipped(!isFlipped);
    
    Animated.spring(flipAnimation, {
      toValue,
      friction: 8,
      tension: 10,
      useNativeDriver: true
    }).start();
  };

  const handleRate = async (rating: number) => {
    if (savingReview) return;
    setSavingReview(true);

    const cardId = cards[currentIdx]._id;

    try {
      // 1. Submit SM-2 review rating to server
      await apiClient.post(`/flashcards/review/${cardId}`, { rating });

      // 2. Log study minutes as a side effect
      await apiClient.post('/progress/session', {
        subject: cards[currentIdx].subject,
        type: 'free',
        durationMin: 2
      });

      // Advance card index
      if (currentIdx < cards.length - 1) {
        // Reset flip animation
        setIsFlipped(false);
        flipAnimation.setValue(0);
        setCurrentIdx(currentIdx + 1);
      } else {
        Alert.alert('Deck Finished', 'Great job! You have reviewed all flashcards due for today.');
        fetchDueCards();
      }
    } catch (e) {
      console.error('Failed to rate card review:', e);
      Alert.alert('Review Error', 'Failed to save card rating.');
    } finally {
      setSavingReview(false);
    }
  };

  // Setup interpolation for animations
  const frontInterpolate = flipAnimation.interpolate({
    inputRange: [0, 180],
    outputRange: ['0deg', '180deg']
  });

  const backInterpolate = flipAnimation.interpolate({
    inputRange: [0, 180],
    outputRange: ['180deg', '360deg']
  });

  const frontAnimatedStyle = {
    transform: [{ rotateY: frontInterpolate }]
  };

  const backAnimatedStyle = {
    transform: [{ rotateY: backInterpolate }]
  };

  if (loading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={Colors.dark.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {cards.length === 0 ? (
        <View style={[styles.card, { alignItems: 'center', paddingVertical: 40 }]}>
          <Ionicons name="checkmark-done-circle-outline" size={64} color={Colors.dark.green} />
          <Text style={styles.emptyTitle}>All caught up!</Text>
          <Text style={styles.emptyDesc}>No flashcards are due for review today. Go to Scan Screen to generate flashcards from textbooks.</Text>
          <TouchableOpacity style={styles.btnRefresh} onPress={fetchDueCards}>
            <Text style={styles.btnRefreshText}>Check Again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.reviewerContainer}>
          <Text style={styles.deckProgress}>Card {currentIdx + 1} of {cards.length}</Text>
          <Text style={styles.deckSubject}>{cards[currentIdx].subject} - {cards[currentIdx].topic}</Text>

          {/* Interactive Flip Card Container */}
          <TouchableOpacity activeOpacity={0.9} style={styles.flipCardOuter} onPress={handleFlip}>
            <View style={{ flex: 1 }}>
              {/* Front Side */}
              <Animated.View style={[styles.flipCard, styles.flipCardFront, frontAnimatedStyle, isFlipped && styles.hiddenBackface]}>
                <Text style={styles.cardHeader}>FRONT</Text>
                <Text style={styles.cardContentText}>{cards[currentIdx].front}</Text>
                <Text style={styles.tapText}>👆 Tap card to see answer</Text>
              </Animated.View>

              {/* Back Side */}
              <Animated.View style={[styles.flipCard, styles.flipCardBack, backAnimatedStyle, !isFlipped && styles.hiddenBackface]}>
                <Text style={[styles.cardHeader, { color: Colors.dark.green }]}>BACK</Text>
                <Text style={styles.cardContentText}>{cards[currentIdx].back}</Text>
                <Text style={styles.tapText}>👆 Tap card to see question</Text>
              </Animated.View>
            </View>
          </TouchableOpacity>

          {/* rating buttons */}
          <View style={styles.ratingSection}>
            <Text style={styles.ratingTitle}>Rate your recall memory:</Text>
            <View style={styles.ratingRow}>
              <TouchableOpacity style={[styles.rateBtn, { backgroundColor: Colors.dark.redLight }]} onPress={() => handleRate(0)}>
                <Text style={[styles.rateBtnChar, { color: Colors.dark.red }]}>0</Text>
                <Text style={[styles.rateBtnLabel, { color: Colors.dark.red }]}>Forgot</Text>
              </TouchableOpacity>

              <TouchableOpacity style={[styles.rateBtn, { backgroundColor: Colors.dark.amberLight }]} onPress={() => handleRate(3)}>
                <Text style={[styles.rateBtnChar, { color: Colors.dark.amber }]}>3</Text>
                <Text style={[styles.rateBtnLabel, { color: Colors.dark.amber }]}>Hard</Text>
              </TouchableOpacity>

              <TouchableOpacity style={[styles.rateBtn, { backgroundColor: 'rgba(139, 92, 246, 0.1)' }]} onPress={() => handleRate(4)}>
                <Text style={[styles.rateBtnChar, { color: Colors.dark.purple }]}>4</Text>
                <Text style={[styles.rateBtnLabel, { color: Colors.dark.purple }]}>Good</Text>
              </TouchableOpacity>

              <TouchableOpacity style={[styles.rateBtn, { backgroundColor: Colors.dark.greenLight }]} onPress={() => handleRate(5)}>
                <Text style={[styles.rateBtnChar, { color: Colors.dark.green }]}>5</Text>
                <Text style={[styles.rateBtnLabel, { color: Colors.dark.green }]}>Easy</Text>
              </TouchableOpacity>
            </View>
          </View>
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
    padding: 24,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.dark.text,
    marginTop: 16,
  },
  emptyDesc: {
    fontSize: 13,
    color: Colors.dark.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 18,
  },
  btnRefresh: {
    backgroundColor: Colors.dark.primary,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    marginTop: 20,
  },
  btnRefreshText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 13.5,
  },
  reviewerContainer: {
    alignItems: 'center',
  },
  deckProgress: {
    fontSize: 12,
    color: Colors.dark.textMuted,
    fontWeight: 'bold',
  },
  deckSubject: {
    fontSize: 15,
    fontWeight: 'bold',
    color: Colors.dark.primary,
    marginTop: 4,
    marginBottom: 20,
  },
  flipCardOuter: {
    width: '100%',
    height: 320,
    marginBottom: 24,
  },
  flipCard: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Colors.dark.surface,
    borderWidth: 1.5,
    borderColor: Colors.dark.border,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'space-between',
    backfaceVisibility: 'hidden',
  },
  flipCardFront: {
    // Normal style
  },
  flipCardBack: {
    borderColor: Colors.dark.green,
    // Rotated style by default
  },
  hiddenBackface: {
    // Hide when card is facing the other direction
    opacity: 0,
  },
  cardHeader: {
    fontSize: 10,
    fontWeight: 'bold',
    color: Colors.dark.primary,
    letterSpacing: 1.5,
  },
  cardContentText: {
    fontSize: 17,
    color: Colors.dark.text,
    textAlign: 'center',
    lineHeight: 24,
    fontWeight: '500',
  },
  tapText: {
    fontSize: 11,
    color: Colors.dark.textMuted,
  },
  ratingSection: {
    width: '100%',
    backgroundColor: Colors.dark.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.dark.borderSecondary,
  },
  ratingTitle: {
    color: Colors.dark.textSecondary,
    fontSize: 12,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 14,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  ratingRow: {
    flexDirection: 'row',
    gap: 8,
  },
  rateBtn: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rateBtnChar: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  rateBtnLabel: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
  },
});
