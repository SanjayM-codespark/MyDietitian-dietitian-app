import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { KeyboardStickyView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { errorMessage } from '../api/client';
import { ApiTicket, ApiTicketMessage, getTicket, replyTicket } from '../api/dietitian';
import { appAlert } from '../components/AppAlert';
import Icon from '../components/Icon';
import ScreenHeader from '../components/ScreenHeader';
import { formatShortDate, formatTime } from '../data/practice';
import { ScreenProps } from '../navigation/types';
import { colors, fonts } from '../theme';
import { categoryLabel, TicketStatus } from './SupportScreen';

const REPLY_MAX = 1000;

// One support ticket: the conversation with support and a reply box.
export default function TicketScreen({ navigation, route }: ScreenProps<'Ticket'>) {
  const insets = useSafeAreaInsets();
  const { ticketId, created } = route.params;
  const [ticket, setTicket] = useState<ApiTicket | null>(null);
  const [messages, setMessages] = useState<ApiTicketMessage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const load = useCallback(async () => {
    try {
      const res = await getTicket(ticketId);
      setTicket(res.ticket);
      setMessages(res.messages);
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [ticketId]);

  useEffect(() => {
    load();
  }, [load]);

  const closed = !!ticket && /closed|resolved/i.test(ticket.status);

  const send = async () => {
    const text = reply.trim();
    if (!text || sending) {
      return;
    }
    setSending(true);
    try {
      const res = await replyTicket(ticketId, text);
      setTicket(res.ticket);
      setMessages(res.messages);
      setReply('');
    } catch (e) {
      appAlert('Could not send your reply', errorMessage(e), undefined, { tone: 'warning' });
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      <ScreenHeader title={ticket?.code ?? 'Ticket'} onBack={() => navigation.goBack()} />

      {!ticket ? (
        <View style={styles.center}>
          {error ? (
            <>
              <Text style={styles.errorText}>{error}</Text>
              <Pressable onPress={load} hitSlop={8}>
                <Text style={styles.retry}>Try again</Text>
              </Pressable>
            </>
          ) : (
            <ActivityIndicator color={colors.primary} />
          )}
        </View>
      ) : (
        <>
          <ScrollView
            ref={scrollRef}
            style={styles.flex}
            contentContainerStyle={styles.body}
            onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.summary}>
              <View style={styles.summaryTop}>
                <Text style={styles.category}>{categoryLabel(ticket.category)}</Text>
                <TicketStatus status={ticket.status} />
              </View>
              <Text style={styles.subject}>{ticket.subject}</Text>
              <Text style={styles.opened}>Opened {formatShortDate(new Date(ticket.created_at))}</Text>
            </View>

            {created && (
              <View style={styles.notice}>
                <Icon name="check" size={16} strokeWidth={2.6} color={colors.primary} />
                <Text style={styles.noticeText}>Ticket sent. Our team will reply here.</Text>
              </View>
            )}

            {messages.map((m, i) => {
              const mine = !m.from_support;
              const at = new Date(m.at);
              return (
                <View key={`${m.at}-${i}`} style={[styles.bubbleRow, mine && styles.bubbleRowMine]}>
                  <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleSupport]}>
                    {!mine && <Text style={styles.author}>{m.author}</Text>}
                    <Text style={[styles.messageText, mine && styles.messageTextMine]}>{m.body}</Text>
                    <Text style={[styles.time, mine && styles.timeMine]}>
                      {formatShortDate(at)}, {formatTime(at)}
                    </Text>
                  </View>
                </View>
              );
            })}
          </ScrollView>

          <KeyboardStickyView offset={{ opened: insets.bottom }}>
            {closed ? (
              <Text style={[styles.closed, { paddingBottom: Math.max(insets.bottom, 16) }]}>
                This ticket is closed. Raise a new ticket if you still need help.
              </Text>
            ) : (
              <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
                <TextInput
                  value={reply}
                  onChangeText={t => setReply(t.slice(0, REPLY_MAX))}
                  placeholder="Write a reply…"
                  placeholderTextColor={colors.placeholder}
                  multiline
                  maxLength={REPLY_MAX}
                  style={styles.input}
                />
                <Pressable
                  onPress={send}
                  disabled={!reply.trim() || sending}
                  style={[styles.send, (!reply.trim() || sending) && styles.sendOff]}
                  accessibilityRole="button"
                  accessibilityLabel="Send reply"
                >
                  {sending ? (
                    <ActivityIndicator color={colors.white} size="small" />
                  ) : (
                    <Icon name="arrowRight" size={20} strokeWidth={2.4} color={colors.white} />
                  )}
                </Pressable>
              </View>
            )}
          </KeyboardStickyView>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  errorText: { fontFamily: fonts.medium, fontSize: 14, color: colors.textSoft, textAlign: 'center' },
  retry: { marginTop: 12, fontFamily: fonts.bold, fontSize: 13, color: colors.primary },
  body: { paddingHorizontal: 17, paddingTop: 8, paddingBottom: 16, gap: 12 },
  summary: { padding: 14, borderRadius: 14, backgroundColor: colors.surface },
  summaryTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  category: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.textMuted },
  subject: { marginTop: 8, fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  opened: { marginTop: 4, fontFamily: fonts.medium, fontSize: 12, color: colors.textSoft },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.limeTint,
  },
  noticeText: { flex: 1, fontFamily: fonts.semiBold, fontSize: 13, color: colors.primary },
  bubbleRow: { flexDirection: 'row' },
  bubbleRowMine: { justifyContent: 'flex-end' },
  bubble: { maxWidth: '82%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16 },
  bubbleSupport: { backgroundColor: colors.surface, borderTopLeftRadius: 4 },
  bubbleMine: { backgroundColor: colors.primary, borderTopRightRadius: 4 },
  author: { marginBottom: 4, fontFamily: fonts.bold, fontSize: 12, color: colors.primary },
  messageText: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.text },
  messageTextMine: { color: colors.white },
  time: { marginTop: 6, fontFamily: fonts.medium, fontSize: 10.5, color: colors.textMuted },
  timeMine: { color: '#B9CFC3', textAlign: 'right' },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingHorizontal: 17,
    paddingTop: 10,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  input: {
    flex: 1,
    minHeight: 46,
    maxHeight: 120,
    paddingHorizontal: 14,
    paddingTop: 13,
    paddingBottom: 13,
    borderRadius: 23,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.text,
  },
  send: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendOff: { opacity: 0.4 },
  closed: {
    paddingHorizontal: 24,
    paddingTop: 14,
    textAlign: 'center',
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.textSoft,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
