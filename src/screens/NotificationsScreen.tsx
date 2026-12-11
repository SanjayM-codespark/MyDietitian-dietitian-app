import React, { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { errorMessage } from '../api/client';
import {
  ApiNotification,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../api/dietitian';
import Icon, { IconName } from '../components/Icon';
import ScreenHeader from '../components/ScreenHeader';
import { formatShortDate, formatTime, isToday } from '../data/practice';
import { ScreenProps } from '../navigation/types';
import { colors, fonts } from '../theme';

const KIND_ICON: Record<string, IconName> = { appointment: 'calendar', payment: 'coins', general: 'bell' };

function when(d: Date) {
  const mins = Math.floor((Date.now() - d.getTime()) / 60000);
  if (isToday(d)) {
    if (mins < 1) {
      return 'Just now';
    }
    if (mins < 60) {
      return `${mins} min ago`;
    }
    return formatTime(d);
  }
  return `${formatShortDate(d)}, ${formatTime(d)}`;
}

// GET /notifications — booking requests, cancellations, payouts, reviews, verification.
export default function NotificationsScreen({ navigation }: ScreenProps<'Notifications'>) {
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<ApiNotification[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pulling, setPulling] = useState(false);

  const load = useCallback(async () => {
    try {
      setItems((await listNotifications()).data);
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const unread = (items ?? []).filter(n => !n.read).length;

  const readAll = () => {
    setItems(prev => prev?.map(n => ({ ...n, read: true })) ?? prev);
    markAllNotificationsRead().catch(() => {});
  };

  const open = (n: ApiNotification) => {
    if (!n.read) {
      setItems(prev => prev?.map(x => (x.id === n.id ? { ...x, read: true } : x)) ?? prev);
      markNotificationRead(n.id).catch(() => {});
    }
    if (n.booking_id) {
      navigation.navigate('ConsultationDetails', { appointmentId: n.booking_id });
    } else if (n.kind === 'payment') {
      navigation.navigate('Withdrawals');
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      <ScreenHeader
        title="Notifications"
        onBack={() => navigation.goBack()}
        right={
          unread > 0 ? (
            <Pressable onPress={readAll} hitSlop={10} accessibilityRole="button">
              <Text style={styles.readAll}>Read all</Text>
            </Pressable>
          ) : undefined
        }
      />
      <FlatList
        data={items ?? []}
        keyExtractor={n => n.id}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 24 }]}
        refreshControl={
          <RefreshControl
            refreshing={pulling}
            onRefresh={async () => {
              setPulling(true);
              await load();
              setPulling(false);
            }}
            tintColor={colors.primary}
          />
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => open(item)}
            style={({ pressed }) => [styles.item, !item.read && styles.unread, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={`${item.read ? '' : 'Unread. '}${item.title}. ${item.body}`}
          >
            <View style={styles.icon}>
              <Icon name={KIND_ICON[item.kind] ?? 'bell'} size={20} strokeWidth={1.8} color={colors.primary} />
            </View>
            <View style={styles.flex}>
              <View style={styles.titleRow}>
                <Text style={styles.title} numberOfLines={1}>
                  {item.title}
                </Text>
                {!item.read && <View style={styles.dot} />}
              </View>
              <Text style={styles.body}>{item.body}</Text>
              <Text style={styles.time}>{when(new Date(item.at))}</Text>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            {items == null && !error ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <>
                <Icon name="bell" size={40} strokeWidth={1.5} color={colors.textMuted} />
                <Text style={styles.emptyTitle}>{error ? 'Could not load notifications' : 'No notifications yet'}</Text>
                {!!error && <Text style={styles.emptySub}>{error}</Text>}
              </>
            )}
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  pressed: { opacity: 0.85 },
  readAll: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.primary },
  list: { paddingHorizontal: 17, paddingTop: 8, gap: 10 },
  item: { flexDirection: 'row', gap: 12, padding: 14, borderRadius: 14, backgroundColor: colors.surface },
  unread: { backgroundColor: '#F1FAE8' },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.limeTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 14, color: colors.text },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.danger },
  body: { marginTop: 3, fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: colors.textBody },
  time: { marginTop: 6, fontFamily: fonts.medium, fontSize: 11.5, color: colors.textMuted },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyTitle: { marginTop: 14, fontFamily: fonts.bold, fontSize: 15, color: colors.primary },
  emptySub: { marginTop: 4, fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, textAlign: 'center' },
});
