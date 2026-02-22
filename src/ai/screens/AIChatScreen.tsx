import React, { useState, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  FlatList, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAIChat } from '../hooks/useAIChat';
import { useAIUsage } from '@/billing/hooks/useBilling';

interface Props {
  navigation: { goBack: () => void; navigate: (s: string) => void };
}

export function AIChatScreen({ navigation }: Props) {
  const [input, setInput] = useState('');
  const listRef = useRef<FlatList>(null);
  const { messages, send, isLoading, budgetExceeded, clearSession } = useAIChat('analytics');
  const usage = useAIUsage();

  const handleSend = useCallback(() => {
    const text = input.trim();
    if (!text || isLoading || budgetExceeded) return;
    setInput('');
    send(text);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  }, [input, isLoading, budgetExceeded, send]);

  const pct = usage.data
    ? Math.min((usage.data.currentMonthUsd / usage.data.monthlyCapUsd) * 100, 100)
    : 0;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={navigation.goBack}>
          <Text style={styles.back}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>AI Copilot</Text>
        <TouchableOpacity onPress={clearSession}>
          <Text style={styles.clearBtn}>Clear</Text>
        </TouchableOpacity>
      </View>

      {/* Budget bar */}
      {usage.data && (
        <View style={styles.budgetBar}>
          <View style={[styles.budgetFill, { width: `${pct}%` as any, backgroundColor: pct >= 80 ? '#f59e0b' : '#1a56db' }]} />
          <Text style={styles.budgetText}>
            AI Budget: ${usage.data.currentMonthUsd.toFixed(2)} / ${usage.data.monthlyCapUsd.toFixed(2)}
          </Text>
        </View>
      )}

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={90}
      >
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(_, i) => String(i)}
          contentContainerStyle={styles.messageList}
          onContentSizeChange={() => listRef.current?.scrollToEnd()}
          ListEmptyComponent={
            <View style={styles.emptyChat}>
              <Text style={styles.emptyChatIcon}>🤖</Text>
              <Text style={styles.emptyChatTitle}>AI Analytics Copilot</Text>
              <Text style={styles.emptyChatSub}>
                Ask about revenue, top products, trends, or get reorder suggestions.
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={[styles.bubble, item.role === 'user' ? styles.userBubble : styles.aiBubble]}>
              <Text style={[styles.bubbleText, item.role === 'user' ? styles.userText : styles.aiText]}>
                {item.content}
              </Text>
              {item.role === 'assistant' && (
                <View style={styles.dataFreshness}>
                  <Text style={styles.dataFreshnessText}>📊 Based on live data</Text>
                </View>
              )}
            </View>
          )}
        />

        {budgetExceeded && (
          <View style={styles.budgetExceededBanner}>
            <Text style={styles.budgetExceededText}>
              ⚠️ Monthly AI budget exceeded. Go to Billing to increase the cap.
            </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Billing')}>
              <Text style={styles.budgetLink}>View Billing →</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.inputBar}>
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder="Ask about your business..."
            placeholderTextColor="#9ca3af"
            multiline
            maxLength={4000}
            editable={!budgetExceeded}
            returnKeyType="send"
            onSubmitEditing={handleSend}
          />
          <TouchableOpacity
            style={[styles.sendBtn, (!input.trim() || isLoading || budgetExceeded) && styles.sendBtnDisabled]}
            onPress={handleSend}
            disabled={!input.trim() || isLoading || budgetExceeded}
          >
            {isLoading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.sendBtnText}>↑</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb',
  },
  back: { fontSize: 15, color: '#1a56db', fontWeight: '600' },
  title: { fontSize: 18, fontWeight: '700', color: '#111827' },
  clearBtn: { fontSize: 14, color: '#6b7280' },
  budgetBar: { height: 24, backgroundColor: '#e5e7eb', justifyContent: 'center', overflow: 'hidden' },
  budgetFill: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  budgetText: { fontSize: 10, color: '#374151', paddingHorizontal: 8, fontWeight: '600', zIndex: 1 },
  messageList: { padding: 16, gap: 12, flexGrow: 1 },
  emptyChat: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 10 },
  emptyChatIcon: { fontSize: 52 },
  emptyChatTitle: { fontSize: 18, fontWeight: '700', color: '#111827' },
  emptyChatSub: { fontSize: 13, color: '#6b7280', textAlign: 'center', maxWidth: 280 },
  bubble: { maxWidth: '80%', borderRadius: 14, padding: 12, gap: 6 },
  userBubble: { backgroundColor: '#1a56db', alignSelf: 'flex-end', borderBottomRightRadius: 4 },
  aiBubble: { backgroundColor: '#fff', alignSelf: 'flex-start', borderBottomLeftRadius: 4, borderWidth: 1, borderColor: '#e5e7eb' },
  bubbleText: { fontSize: 15, lineHeight: 22 },
  userText: { color: '#fff' },
  aiText: { color: '#111827' },
  dataFreshness: { flexDirection: 'row', alignItems: 'center' },
  dataFreshnessText: { fontSize: 10, color: '#9ca3af' },
  budgetExceededBanner: {
    backgroundColor: '#fef3c7', padding: 12, borderTopWidth: 1, borderTopColor: '#fde68a',
    gap: 4,
  },
  budgetExceededText: { fontSize: 13, color: '#92400e' },
  budgetLink: { fontSize: 13, color: '#1a56db', fontWeight: '600' },
  inputBar: {
    flexDirection: 'row', alignItems: 'flex-end', gap: 8,
    padding: 12, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#e5e7eb',
  },
  input: {
    flex: 1, backgroundColor: '#f3f4f6', borderRadius: 20,
    paddingHorizontal: 16, paddingVertical: 10, fontSize: 15, color: '#111827',
    maxHeight: 120,
  },
  sendBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#1a56db', justifyContent: 'center', alignItems: 'center' },
  sendBtnDisabled: { backgroundColor: '#93c5fd' },
  sendBtnText: { color: '#fff', fontSize: 20, fontWeight: '700' },
});
