import React, { useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { Pressable, ScrollView, StatusBar, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Card from '../components/Card';
import Icon from '../components/Icon';
import ScreenHeader from '../components/ScreenHeader';
import { errorMessage } from '../api/client';
import { appAlert } from '../components/AppAlert';
import { usePractice } from '../context/PracticeContext';
import { DAYS, formatMinutes } from '../data/practice';
import { ScreenProps } from '../navigation/types';
import { colors, fonts } from '../theme';

export default function AvailabilityScreen({ navigation }: ScreenProps<'Availability'>) {
  const insets = useSafeAreaInsets();
  const { accepting, setAccepting, availability, setDay, refreshAvailability } = usePractice();
  const failed = (e: unknown) => appAlert('Could not update availability', errorMessage(e), undefined, { tone: 'warning' });

  useFocusEffect(
    useCallback(() => {
      refreshAvailability().catch(() => {});
    }, [refreshAvailability]),
  );

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      <ScreenHeader title="Availability" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
        <Card style={styles.status}>
          <View style={styles.statusIcon}>
            <Icon name="calendarTab" size={20} strokeWidth={1.8} color={colors.text} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.statusTitle}>Availability Status</Text>
            <Text style={styles.statusText}>
              {accepting ? 'You’re accepting new bookings.' : 'Let patients know if you’re accepting new bookings.'}
            </Text>
          </View>
          <Switch
            value={accepting}
            onValueChange={on => setAccepting(on).catch(failed)}
            trackColor={{ false: colors.track, true: colors.primary }}
            thumbColor={colors.white}
            accessibilityLabel="Accepting new bookings"
          />
        </Card>

        <Text style={styles.section}>Set Your Availability</Text>
        <Text style={styles.sectionSub}>Choose the days you're available for consultations.</Text>

        <Card style={[styles.days, !accepting && styles.dimmed]}>
          {DAYS.map((d, i) => {
            const day = availability[d.key];
            return (
              <View key={d.key} style={[styles.day, i < DAYS.length - 1 && styles.divider]}>
                <Pressable
                  onPress={() => setDay(d.key, { ...day, enabled: !day.enabled }).catch(failed)}
                  hitSlop={8}
                  style={[styles.checkbox, day.enabled && styles.checkboxOn]}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: day.enabled }}
                  accessibilityLabel={`Available on ${d.label}`}
                >
                  {day.enabled && <Icon name="check" size={12} strokeWidth={3} color={colors.white} />}
                </Pressable>
                <Pressable
                  onPress={() => navigation.navigate('DayAvailability', { day: d.key })}
                  style={styles.dayMain}
                  accessibilityRole="button"
                  accessibilityLabel={`${d.label}, ${day.enabled ? `${formatMinutes(day.hours.start)} to ${formatMinutes(day.hours.end)}` : 'not available'}`}
                >
                  <Text style={styles.dayName}>{d.label}</Text>
                  <View style={[styles.hours, !day.enabled && styles.hoursOff]}>
                    <Text style={[styles.hoursText, !day.enabled && styles.hoursTextOff]}>
                      {day.enabled
                        ? `${formatMinutes(day.hours.start)} - ${formatMinutes(day.hours.end)}`
                        : 'Not Available'}
                    </Text>
                  </View>
                  <Icon name="chevronRight" size={20} strokeWidth={2.2} color={colors.text} />
                </Pressable>
              </View>
            );
          })}
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { paddingHorizontal: 17, paddingTop: 12 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  statusIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EEF3EF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusTitle: { fontFamily: fonts.bold, fontSize: 15.5, color: colors.text },
  statusText: { marginTop: 3, fontFamily: fonts.regular, fontSize: 12, lineHeight: 16, color: colors.textBody },
  section: { marginTop: 24, fontFamily: fonts.bold, fontSize: 16, color: colors.primary },
  sectionSub: { marginTop: 3, marginBottom: 12, fontFamily: fonts.regular, fontSize: 12.5, color: colors.textBody },
  days: { paddingVertical: 2 },
  dimmed: { opacity: 0.55 },
  day: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  dayMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 15 },
  dayName: { flex: 1, fontFamily: fonts.semiBold, fontSize: 15.5, color: colors.text },
  hours: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: colors.limeTint },
  hoursOff: { backgroundColor: '#E8EBE9' },
  hoursText: { fontFamily: fonts.medium, fontSize: 13, color: colors.text },
  hoursTextOff: { color: colors.textSoft },
});
