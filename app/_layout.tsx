import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { Provider, useSelector } from 'react-redux';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { store, bootstrapAuth, RootState } from '../store';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import Colors from '../constants/colors';

const queryClient = new QueryClient();

// Auth navigation guard component
function NavigationGuard({ children }: { children: React.ReactNode }) {
  const { isLoggedIn, loading } = useSelector((state: RootState) => state.auth);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!isLoggedIn && !inAuthGroup) {
      // Redirect to login if not logged in and not in auth screens
      router.replace('/(auth)/login');
    } else if (isLoggedIn && inAuthGroup) {
      // Redirect to tabs if logged in and trying to access auth screens
      router.replace('/(tabs)');
    }
  }, [isLoggedIn, loading, segments]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.dark.primary} />
      </View>
    );
  }

  return <>{children}</>;
}

function InnerLayout() {
  return (
    <NavigationGuard>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="ai-tools/chat" options={{ title: 'AI Tutor Chat', headerShown: true, headerStyle: { backgroundColor: Colors.dark.bgSecondary }, headerTintColor: Colors.dark.text }} />
        <Stack.Screen name="ai-tools/math" options={{ title: 'Math Solver', headerShown: true, headerStyle: { backgroundColor: Colors.dark.bgSecondary }, headerTintColor: Colors.dark.text }} />
        <Stack.Screen name="ai-tools/quiz" options={{ title: 'AI Quiz Runner', headerShown: true, headerStyle: { backgroundColor: Colors.dark.bgSecondary }, headerTintColor: Colors.dark.text }} />
        <Stack.Screen name="ai-tools/flashcards" options={{ title: 'Spaced Repetition Flashcards', headerShown: true, headerStyle: { backgroundColor: Colors.dark.bgSecondary }, headerTintColor: Colors.dark.text }} />
        <Stack.Screen name="ai-tools/translator" options={{ title: 'AI Translator', headerShown: true, headerStyle: { backgroundColor: Colors.dark.bgSecondary }, headerTintColor: Colors.dark.text }} />
      </Stack>
    </NavigationGuard>
  );
}

export default function RootLayout() {
  useEffect(() => {
    bootstrapAuth();
  }, []);

  return (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <InnerLayout />
      </QueryClientProvider>
    </Provider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: Colors.dark.bg,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
