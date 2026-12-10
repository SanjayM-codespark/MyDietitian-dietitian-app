import React from 'react';
import { Image, Pressable, ScrollView, StatusBar, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import Card from '../components/Card';
import Icon, { IconName } from '../components/Icon';
import { TAB_BAR_SPACE } from '../components/TabBar';
import { useAppointmentActions } from '../components/useAppointmentActions';
import { usePractice } from '../context/PracticeContext';
import { useRegistration } from '../context/RegistrationContext';
import { formatDate, formatRange, formatTime, getPatient, isToday, ME, MODE_LABEL } from '../data/practice';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { colors, fonts } from '../theme';
import { appAlert } from '../components/AppAlert';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Home'>,
  NativeStackScreenProps<RootStackParamList>
>;

// TODO: from the API. Icons stand in for the Figma's 3D illustrations until they're exported.
const STATS: { value: string; label: string; icon: IconName; tint: string; fg: string }[] = [
  { value: '12', label: "Today's Bookings", icon: 'calendarTab', tint: '#E4EEFF', fg: '#3B6FD8' },
  { value: '142', label: 'Active Patients', icon: 'user', tint: '#FFEADF', fg: '#E0662C' },
  { value: 'RM 1200', label: "This Month's Earnings", icon: 'coins', tint: '#FFF3D6', fg: '#C98A12' },
  { value: '36', label: 'Diet Plans Shared', icon: 'document', tint: '#E3F5DA', fg: '#3E9B2F' },
];

export default function HomeScreen({ navigation }: Props) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { appointments } = usePractice();
  const { registration } = useRegistration();
  const actions = useAppointmentActions();

  const name = registration.fullName.trim() || ME.name;
  const firstName = name.split(' ').slice(0, 2).join(' ');

  const request = appointments
    .filter(a => a.status === 'pending')
    .sort((a, b) => a.start.getTime() - b.start.getTime())[0];
  const today = appointments
    .filter(a => a.status === 'upcoming' && isToday(a.start))
    .sort((a, b) => a.start.getTime() - b.start.getTime());

  // TODO: notifications screen for dietitians (not in the Figma yet)
  const openNotifications = () => appAlert('Notifications', 'You have no new notifications.', undefined, { icon: 'bell' });

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />
      <Svg width={width} height={300} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <LinearGradient id="glow" x1="0" y1="0" x2="0.4" y2="1">
            <Stop offset="0" stopColor="#D3F0E4" />
            <Stop offset="0.5" stopColor="#ECF8DD" />
            <Stop offset="1" stopColor={colors.background} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={width} height={300} fill="url(#glow)" />
      </Svg>

      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + TAB_BAR_SPACE }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Image source={ME.avatar} style={styles.avatar} />
          <View style={styles.flex}>
            <Text style={styles.hi} numberOfLines={1}>
              Hi, {firstName}!
            </Text>
            <Text style={styles.role}>{ME.role}</Text>
          </View>
          <Pressable
            onPress={openNotifications}
            style={styles.bell}
            accessibilityRole="button"
            accessibilityLabel="Notifications"
          >
            <Icon name="bell" size={20} strokeWidth={2} color={colors.text} />
          </Pressable>
        </View>

        <View style={styles.stats}>
          {STATS.map(s => (
            <Card key={s.label} style={styles.stat}>
              <View style={[styles.statIcon, { backgroundColor: s.tint }]}>
                <Icon name={s.icon} size={26} strokeWidth={1.9} color={s.fg} />
              </View>
              <Text style={styles.statValue}>{s.value}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </Card>
          ))}
        </View>

        {request && (
          <View style={styles.sectionRow}>
            <Text style={styles.section}>Upcoming Consultation</Text>
            <Pressable onPress={() => navigation.navigate('Appointments', { tab: 'upcoming' })} hitSlop={10}>
              <Text style={styles.viewAll}>View All</Text>
            </Pressable>
          </View>
        )}
        {request && (
          <View style={styles.request}>
            <View style={styles.requestHead}>
              <Icon name="calendar" size={18} strokeWidth={1.8} color={colors.white} />
              <Text style={styles.requestWhen} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
                {formatDate(request.start)}, {formatRange(request)}
              </Text>
            </View>
            <Pressable onPress={() => actions.open(request)} style={styles.requestBody}>
              <Image source={getPatient(request.patientId).avatar} style={styles.reqAvatar} />
              <View style={styles.flex}>
                <Text style={styles.reqName}>{getPatient(request.patientId).name}</Text>
                <Text style={styles.reqMode}>{MODE_LABEL[request.mode]}</Text>
              </View>
              <View style={styles.modeIcon}>
                <Icon name={request.mode === 'video' ? 'video' : 'location'} size={17} strokeWidth={2} color={colors.primary} />
              </View>
            </Pressable>
            <View style={styles.reqActions}>
              <Pressable
                onPress={() => actions.accept(request)}
                style={({ pressed }) => [styles.accept, pressed && styles.pressed]}
                accessibilityRole="button"
              >
                <Text style={styles.acceptText}>Accept</Text>
              </Pressable>
              <Pressable
                onPress={() => actions.cancel(request)}
                style={({ pressed }) => [styles.decline, pressed && styles.pressed]}
                accessibilityRole="button"
              >
                <Text style={styles.declineText}>Decline</Text>
              </Pressable>
            </View>
          </View>
        )}

        <View style={styles.sectionRow}>
          <Text style={styles.section}>Today’s Consultations</Text>
          <Pressable onPress={() => navigation.navigate('Appointments', { tab: 'upcoming' })} hitSlop={10}>
            <Text style={styles.viewAll}>View All</Text>
          </Pressable>
        </View>

        {today.length === 0 ? (
          <Text style={styles.empty}>No consultations scheduled for today.</Text>
        ) : (
          today.map(a => {
            const p = getPatient(a.patientId);
            return (
              <Pressable key={a.id} onPress={() => actions.open(a)} style={styles.todayWrap}>
                <Card style={styles.todayCard}>
                  <Image source={p.avatar} style={styles.todayAvatar} />
                  <View style={styles.flex}>
                    <Text style={styles.todayName}>{p.name}</Text>
                    <Text style={styles.todayMeta}>
                      {formatTime(a.start)} - {a.mode === 'video' ? 'Video' : 'In-Person'}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => actions.join(a)}
                    style={({ pressed }) => [styles.join, pressed && styles.pressed]}
                    accessibilityRole="button"
                    accessibilityLabel={`${a.mode === 'video' ? 'Join' : 'Start'} consultation with ${p.name}`}
                  >
                    <Text style={styles.joinText}>{a.mode === 'video' ? 'Join' : 'Start'}</Text>
                  </Pressable>
                  <Icon name="chevronRight" size={20} strokeWidth={2.2} color={colors.text} />
                </Card>
              </Pressable>
            );
          })
        )}
      </ScrollView>
      {actions.sheet}
    </View>
  );
}

const PAD = 17;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  pressed: { opacity: 0.8 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: PAD, marginBottom: 18 },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#E6E7E5' },
  hi: { fontFamily: fonts.bold, fontSize: 23, color: colors.primary },
  role: { marginTop: 2, fontFamily: fonts.medium, fontSize: 13, color: colors.textSoft },
  bell: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: PAD },
  stat: { width: '47.8%', paddingVertical: 16 },
  statIcon: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  statValue: { marginTop: 14, fontFamily: fonts.bold, fontSize: 19, color: colors.text },
  statLabel: { marginTop: 2, fontFamily: fonts.regular, fontSize: 11.5, color: colors.textSoft },
  request: {
    marginHorizontal: PAD,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    shadowColor: '#0B1F14',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  requestHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: colors.primary,
  },
  requestWhen: { flex: 1, fontFamily: fonts.medium, fontSize: 13.5, color: colors.white },
  requestBody: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  reqAvatar: { width: 54, height: 54, borderRadius: 27, backgroundColor: '#E6E7E5' },
  reqName: { fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  reqMode: { marginTop: 3, fontFamily: fonts.medium, fontSize: 13, color: colors.textSoft },
  modeIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.limeTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reqActions: { flexDirection: 'row', gap: 12, paddingHorizontal: 14, paddingBottom: 14 },
  accept: {
    flex: 1.2,
    height: 44,
    borderRadius: 999,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  acceptText: { fontFamily: fonts.bold, fontSize: 15, color: colors.white },
  decline: {
    flex: 1,
    height: 44,
    borderRadius: 999,
    backgroundColor: '#EEF1EF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  declineText: { fontFamily: fonts.semiBold, fontSize: 15, color: colors.textMuted },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: PAD,
    marginTop: 24,
    marginBottom: 12,
  },
  section: { fontFamily: fonts.bold, fontSize: 16, color: colors.primary },
  viewAll: { fontFamily: fonts.bold, fontSize: 12, color: colors.primary },
  empty: { paddingHorizontal: PAD, fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
  todayWrap: { paddingHorizontal: PAD, marginBottom: 12 },
  todayCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  todayAvatar: { width: 54, height: 54, borderRadius: 27, backgroundColor: '#E6E7E5' },
  todayName: { fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  todayMeta: { marginTop: 3, fontFamily: fonts.medium, fontSize: 13, color: colors.textSoft },
  join: { height: 34, paddingHorizontal: 20, borderRadius: 999, backgroundColor: colors.primary, justifyContent: 'center' },
  joinText: { fontFamily: fonts.bold, fontSize: 14, color: colors.white },
});
