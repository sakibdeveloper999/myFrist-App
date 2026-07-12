import React, { useState, useRef, useEffect } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, FlatList, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { useAiStream, ChatMessage } from '../../hooks/useAiStream';
import Colors from '../../constants/colors';
import { Ionicons } from '@expo/vector-icons';

export default function Chat() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: "Hello! I'm your AI study companion. Ask me any questions about your SSC/HSC topics!"
    }
  ]);
  const [inputText, setInputText] = useState('');
  
  const { response, isLoading, ask, setResponse } = useAiStream();
  const flatListRef = useRef<FlatList>(null);

  // Monitor live streaming chunks
  useEffect(() => {
    if (response) {
      // Update the last message if it's from the assistant, or add it
      setMessages(prev => {
        const last = prev[prev.length - 1];
        if (last && last.role === 'assistant') {
          // Update the streaming content
          const updated = [...prev];
          updated[updated.length - 1] = { ...last, content: response };
          return updated;
        } else {
          return [...prev, { role: 'assistant', content: response }];
        }
      });
    }
  }, [response]);

  // Scroll to bottom when messages update
  useEffect(() => {
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [messages]);

  const handleSend = () => {
    if (!inputText.trim() || isLoading) return;

    const userMessage: ChatMessage = { role: 'user', content: inputText.trim() };
    const newMessages = [...messages, userMessage];
    
    setMessages(newMessages);
    setInputText('');
    
    // Clear hook buffer before starting stream
    setResponse('');

    // Trigger AI streaming API request
    ask(newMessages);
  };

  const renderItem = ({ item }: { item: ChatMessage }) => {
    const isUser = item.role === 'user';
    return (
      <View style={[
        styles.messageContainer,
        isUser ? styles.userContainer : styles.assistantContainer
      ]}>
        {!isUser && (
          <View style={styles.tutorIcon}>
            <Ionicons name="sparkles" size={14} color="#fff" />
          </View>
        )}
        <View style={[
          styles.bubble,
          isUser ? styles.userBubble : styles.assistantBubble
        ]}>
          <Text style={[
            styles.messageText,
            isUser ? styles.userText : styles.assistantText
          ]}>
            {item.content}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      style={styles.container}
    >
      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderItem}
        keyExtractor={(_, index) => index.toString()}
        contentContainerStyle={styles.listContent}
        ListFooterComponent={() => (
          isLoading && response === '' ? (
            <View style={styles.loadingBubbleContainer}>
              <View style={styles.tutorIcon}>
                <Ionicons name="sparkles" size={14} color="#fff" />
              </View>
              <View style={[styles.bubble, styles.assistantBubble, styles.loadingBubble]}>
                <ActivityIndicator size="small" color={Colors.dark.primary} />
              </View>
            </View>
          ) : null
        )}
      />

      <View style={styles.inputArea}>
        <TextInput
          style={styles.input}
          placeholder="Ask AI Tutor a question..."
          placeholderTextColor={Colors.dark.textMuted}
          value={inputText}
          onChangeText={setInputText}
          multiline
          maxHeight={100}
        />
        <TouchableOpacity 
          style={[styles.sendBtn, (!inputText.trim() || isLoading) && styles.sendBtnDisabled]} 
          onPress={handleSend}
          disabled={!inputText.trim() || isLoading}
        >
          <Ionicons name="send" size={18} color="#fff" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.bg,
  },
  listContent: {
    padding: 16,
    paddingBottom: 24,
    gap: 16,
  },
  messageContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    maxWidth: '85%',
  },
  userContainer: {
    alignSelf: 'flex-end',
  },
  assistantContainer: {
    alignSelf: 'flex-start',
  },
  tutorIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.dark.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    marginBottom: 2,
  },
  bubble: {
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  userBubble: {
    backgroundColor: Colors.dark.primary,
    borderBottomRightRadius: 2,
  },
  assistantBubble: {
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.borderSecondary,
    borderBottomLeftRadius: 2,
  },
  messageText: {
    fontSize: 14.5,
    lineHeight: 20,
  },
  userText: {
    color: '#fff',
  },
  assistantText: {
    color: Colors.dark.text,
  },
  loadingBubbleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  loadingBubble: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputArea: {
    flexDirection: 'row',
    backgroundColor: Colors.dark.bgSecondary,
    borderTopWidth: 1,
    borderTopColor: Colors.dark.borderSecondary,
    padding: 12,
    alignItems: 'center',
    gap: 10,
  },
  input: {
    flex: 1,
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.borderSecondary,
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 16,
    color: Colors.dark.text,
    fontSize: 14,
    textAlignVertical: 'center',
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.dark.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.5,
  },
});
