// src/screens/AI/AIChatScreen.js
// Private on-device assistant that turns the user's saved LifeOS records
// into clear, helpful summaries without requiring a provider account.
import useMotion from '../../hooks/useMotion';
import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  Pressable,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import { useSelector } from 'react-redux';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing, radius } from '../../theme/spacing';
import { sendAssistantMessage } from '../../services/api/aiService';

const AIChatScreen = () => {
  const hidden = useSelector((s) => s.auth.preferences.privateMode);
  return <Guide key={String(hidden)} hidden={hidden} />;
};
const Guide = ({ hidden }) => {
  const motion = useMotion();
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const health = useSelector((state) => state.health);
  const wealth = useSelector((state) => state.wealth);
  const relationship = useSelector((state) => state.relationship);
  const listRef = useRef(null);
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: "Hi! I'm your private LifeOS guide. I use your synced records on this device to help with your health, money, and plans.",
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const handleSend = useCallback(async () => {
    const text = input.trim();
    if (!text || sending) return;

    const userMsg = { id: `u-${Date.now()}`, role: 'user', text };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const reply = await sendAssistantMessage(text, { health, wealth, relationship, hidden });
      setMessages((prev) => [...prev, { id: `a-${Date.now()}`, role: 'assistant', text: reply }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: "I couldn't read your saved LifeOS data just now. Please try again.",
        },
      ]);
    } finally {
      setSending(false);
    }
  }, [input, sending, health, wealth, relationship, hidden]);

  const fillPrompt = (prompt) => {
    setInput(prompt);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={80}
    >
      <View
        style={{
          paddingHorizontal: 18,
          paddingTop: 45,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Text
          accessibilityRole="header"
          style={{ fontSize: 22, fontWeight: '700', color: colors.textPrimary }}
        >
          Local guide
        </Text>
        <Pressable
          accessibilityRole="button"
          disabled={sending}
          hitSlop={12}
          onPress={() => {
            setMessages((m) => m.slice(0, 1));
            setInput('');
          }}
        >
          <Text style={{ color: colors.primary }}>Clear chat</Text>
        </Pressable>
      </View>
      <FlatList
        data={messages}
        ref={listRef}
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.list}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: motion })}
        renderItem={({ item }) => (
          <View
            style={[styles.bubble, item.role === 'user' ? styles.bubbleUser : styles.bubbleAssistant]}
          >
            <Text style={item.role === 'user' ? styles.bubbleTextUser : styles.bubbleTextAssistant}>
              {item.text}
            </Text>
          </View>
        )}
        ListFooterComponent={
          sending ? (
            <View style={[styles.bubble, styles.bubbleAssistant]}>
              <Text style={styles.typing}>Thinking…</Text>
            </View>
          ) : null
        }
      />

      {messages.length === 1 ? (
        <View style={styles.suggestions}>
          {[
            'How is my health today?',
            'What is my budget status?',
            'What is my next important date?',
          ].map((prompt) => (
            <Pressable
              accessibilityRole="button"
              key={prompt}
              style={styles.suggestion}
              onPress={() => fillPrompt(prompt)}
            >
              <Text style={styles.suggestionText}>{prompt}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      <View style={styles.inputRow}>
        <TextInput
          accessibilityLabel="Message the guide"
          maxLength={1000}
          value={input}
          onChangeText={setInput}
          placeholder="Ask your LifeOS assistant..."
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          onSubmitEditing={handleSend}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Send message"
          onPress={handleSend}
          style={[styles.sendBtn, !input.trim() && styles.sendBtnDisabled]}
          disabled={!input.trim() || sending}
        >
          <Icon name="send" size={18} color={colors.onPrimary} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    list: { padding: spacing.lg, paddingTop: spacing['3xl'] },
    bubble: { maxWidth: '80%', borderRadius: radius.lg, padding: spacing.md, marginBottom: spacing.sm },
    bubbleUser: { backgroundColor: colors.primary, alignSelf: 'flex-end', borderBottomRightRadius: 4 },
    bubbleAssistant: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignSelf: 'flex-start',
      borderBottomLeftRadius: 4,
    },
    bubbleTextUser: { color: colors.onPrimary, fontSize: 14 },
    bubbleTextAssistant: { color: colors.textPrimary, fontSize: 14 },
    typing: { color: colors.textMuted, fontSize: 13, fontStyle: 'italic' },
    suggestions: { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, gap: spacing.xs },
    suggestion: {
      alignSelf: 'flex-start',
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.full,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      backgroundColor: colors.surface,
    },
    suggestionText: { color: colors.primary, fontSize: 12, fontWeight: '600' },
    inputRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      padding: spacing.md,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      backgroundColor: colors.surface,
    },
    input: {
      flex: 1,
      backgroundColor: colors.background,
      borderRadius: radius.full,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.sm,
      color: colors.textPrimary,
      fontSize: 14,
    },
    sendBtn: {
      width: 48,
      height: 48,
      borderRadius: radius.full,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sendBtnDisabled: { opacity: 0.45 },
  });

export default AIChatScreen;
