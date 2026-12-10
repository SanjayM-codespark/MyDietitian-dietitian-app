import React from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Card from '../components/Card';
import Icon, { IconName } from '../components/Icon';
import PrimaryButton from '../components/PrimaryButton';
import ScreenHeader from '../components/ScreenHeader';
import { useAppointmentActions } from '../components/useAppointmentActions';
import { usePractice } from '../context/PracticeContext';
import {
  formatDate,
  formatRange,
  getPatient,
  MODE_LABEL,
} from '../data/practice';
import { ScreenProps } from '../navigation/types';
import { colors, fonts } from '../theme';

export default function ConsultationDetailsScreen({
  navigation,
  route,
}: ScreenProps<'ConsultationDetails'>) {
  const insets = useSafeAreaInsets();
  const { getAppointment, complete } = usePractice();
  const actions = useAppointmentActions();
  const a = getAppointment(route.params.appointmentId);

  if (!a) {
    return null;
  }
  const p = getPatient(a.patientId);

  const rows: { icon: IconName; label: string; value: string }[] = [
    { icon: 'calendar', label: 'Appointment Date', value: formatDate(a.start) },
    { icon: 'clock', label: 'Time', value: formatRange(a) },
    {
      icon: a.mode === 'video' ? 'video' : 'location',
      label: 'Mode',
      value: MODE_LABEL[a.mode],
    },
    { icon: 'coins', label: 'Consultation Fee', value: `RM ${a.fee} (Paid)` },
    { icon: 'stethoscope', label: 'Area of consultation', value: a.area },
    {
      icon: 'document',
      label: 'Notes',
      value: a.notes || 'No notes from the patient.',
    },
  ];

  const start = () => {
    if (a.mode === 'video') {
      navigation.navigate('VideoCall', { appointmentId: a.id });
    } else {
      // in person: the session happens at the clinic — mark it done and write the note
      complete(a.id);
      navigation.replace('DietitianNote', { appointmentId: a.id });
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      <ScreenHeader
        title="Consultation Details"
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Card style={styles.patient}>
          <Image source={p.avatar} style={styles.avatar} />
          <View>
            <Text style={styles.name}>{p.name}</Text>
            <Text style={styles.meta}>
              {p.gender}, {p.age} yrs
            </Text>
          </View>
        </Card>

        <Card style={styles.rows}>
          {rows.map((r, i) => (
            <View
              key={r.label}
              style={[styles.row, i < rows.length - 1 && styles.divider]}
            >
              <View style={styles.rowIcon}>
                <Icon
                  name={r.icon}
                  size={18}
                  strokeWidth={1.8}
                  color={colors.text}
                />
              </View>
              <View style={styles.flex}>
                <Text style={styles.rowLabel}>{r.label}</Text>
                <Text style={styles.rowValue}>{r.value}</Text>
              </View>
            </View>
          ))}
        </Card>
      </ScrollView>

      <View
        style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}
      >
        {a.status === 'pending' && (
          <PrimaryButton
            title="Accept Appointment"
            onPress={() => actions.accept(a)}
          />
        )}
        {a.status === 'upcoming' && (
          <PrimaryButton
            title={
              a.mode === 'video'
                ? 'Start Consultation'
                : 'Complete Consultation'
            }
            onPress={start}
          />
        )}
        {a.status === 'completed' && !a.note?.submittedAt && (
          <PrimaryButton
            title={a.note ? 'Continue Dietitian Note' : 'Write Dietitian Note'}
            onPress={() =>
              navigation.navigate('DietitianNote', { appointmentId: a.id })
            }
          />
        )}
        {a.status === 'completed' && !!a.note?.submittedAt && (
          <>
            <PrimaryButton
              title={
                a.sharedFiles?.length
                  ? 'Update Shared Documents'
                  : 'Share Documents'
              }
              onPress={() =>
                navigation.navigate('ConsultationCompleted', {
                  appointmentId: a.id,
                })
              }
            />
            <Pressable
              onPress={() =>
                navigation.navigate('DietitianNote', { appointmentId: a.id })
              }
              hitSlop={8}
              style={styles.link}
              accessibilityRole="button"
            >
              <Text style={styles.linkText}>Edit Dietitian Note</Text>
            </Pressable>
          </>
        )}
      </View>
      {actions.sheet}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: {
    paddingHorizontal: 17,
    paddingTop: 12,
    paddingBottom: 24,
    gap: 14,
  },
  patient: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#E6E7E5',
  },
  name: { fontFamily: fonts.bold, fontSize: 17, color: colors.text },
  meta: {
    marginTop: 3,
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.textSoft,
  },
  rows: { paddingVertical: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 12,
  },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  rowIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#EEF3EF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  rowValue: {
    marginTop: 3,
    fontFamily: fonts.medium,
    fontSize: 12.5,
    lineHeight: 17,
    color: colors.textBody,
  },
  footer: { paddingHorizontal: 17, paddingTop: 12 },
  link: { alignSelf: 'center', marginTop: 12 },
  linkText: {
    fontFamily: fonts.semiBold,
    fontSize: 13.5,
    color: colors.textSoft,
  },
});
