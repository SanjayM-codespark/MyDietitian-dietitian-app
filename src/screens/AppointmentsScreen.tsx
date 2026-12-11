import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, RefreshControl, StatusBar, StyleSheet, Text, View } from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { CompositeScreenProps, useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppointmentCard from '../components/AppointmentCard';
import Icon from '../components/Icon';
import ScreenHeader from '../components/ScreenHeader';
import SegmentedTabs from '../components/SegmentedTabs';
import { TAB_BAR_SPACE } from '../components/TabBar';
import { useAppointmentActions } from '../components/useAppointmentActions';
import { usePractice } from '../context/PracticeContext';
import { AppointmentStatus } from '../data/practice';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { colors, fonts } from '../theme';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Appointments'>,
  NativeStackScreenProps<RootStackParamList>
>;

type Tab = 'upcoming' | 'completed' | 'declined';

const TABS: { value: Tab; label: string }[] = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'completed', label: 'Completed' },
  { value: 'declined', label: 'Declined' },
];

const IN_TAB: Record<Tab, AppointmentStatus[]> = {
  upcoming: ['pending', 'upcoming'],
  completed: ['completed'],
  declined: ['declined'],
};

const EMPTY: Record<Tab, string> = {
  upcoming: 'No upcoming appointments',
  completed: 'No completed consultations yet',
  declined: 'No declined appointments',
};

export default function AppointmentsScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const { appointments, refresh } = usePractice();
  const [pulling, setPulling] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refresh().catch(() => {});
    }, [refresh]),
  );

  const onPull = async () => {
    setPulling(true);
    await refresh().catch(() => {});
    setPulling(false);
  };
  const actions = useAppointmentActions();
  const [tab, setTab] = useState<Tab>(route.params?.tab ?? 'upcoming');

  // "View All" from Home / finishing a consultation can ask for a specific tab
  useEffect(() => {
    if (route.params?.tab) {
      setTab(route.params.tab);
    }
  }, [route.params?.tab]);

  const items = useMemo(
    () =>
      appointments
        .filter(a => IN_TAB[tab].includes(a.status))
        .sort((a, b) =>
          tab === 'upcoming' ? a.start.getTime() - b.start.getTime() : b.start.getTime() - a.start.getTime(),
        ),
    [appointments, tab],
  );

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      <ScreenHeader title="Appointments" onBack={() => navigation.navigate('Home')} />
      <View style={styles.tabs}>
        <SegmentedTabs options={TABS} value={tab} onChange={setTab} />
      </View>

      <FlatList
        data={items}
        keyExtractor={a => a.id}
        refreshControl={<RefreshControl refreshing={pulling} onRefresh={onPull} tintColor={colors.primary} />}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: insets.bottom + TAB_BAR_SPACE },
          items.length === 0 && styles.listEmpty,
        ]}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <AppointmentCard
            appointment={item}
            onPress={() => actions.open(item)}
            onAccept={() => actions.accept(item)}
            onJoin={() => actions.join(item)}
            onReschedule={() => actions.reschedule(item)}
            onCancel={() => actions.cancel(item)}
          />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Icon name="calendarTab" size={40} strokeWidth={1.5} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>{EMPTY[tab]}</Text>
          </View>
        }
      />
      {actions.sheet}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  tabs: { paddingHorizontal: 17, marginTop: 6, marginBottom: 16 },
  list: { paddingHorizontal: 17, gap: 14 },
  listEmpty: { flexGrow: 1 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 60 },
  emptyTitle: { marginTop: 14, fontFamily: fonts.bold, fontSize: 15, color: colors.primary },
});
