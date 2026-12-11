import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { errorMessage } from '../api/client';
import { appAlert } from '../components/AppAlert';
import Card from '../components/Card';
import Icon, { IconName } from '../components/Icon';
import PrimaryButton from '../components/PrimaryButton';
import ScreenHeader from '../components/ScreenHeader';
import { useAppointmentActions } from '../components/useAppointmentActions';
import { usePractice } from '../context/PracticeContext';
import {
  formatDate,
  formatRange,
  formatRM,
  MODE_LABEL,
} from '../data/practice';
import { ScreenProps } from '../navigation/types';
import { colors, fonts } from '../theme';

// the patient app's option ids → readable labels
const LABELS: Record<string, string> = {
  pcos: 'PCOS',
  blood_pressure: 'Blood Pressure',
  cholesterol: 'High Cholesterol',
  weight: 'Weight Management',
  fitness: 'Improve Fitness',
  eat_healthier: 'Eat Healthier',
  manage_pcos: 'Manage PCOS',
  sleep: 'Better Sleep',
  stress: 'Reduce Stress',
  overall_health: 'Overall Health',
  non_veg: 'Non-Vegetarian',
  gluten_free: 'Gluten-Free',
  no_preference: 'No Preference',
  diabetic: 'Diabetic',
};
const label = (id: string) =>
  LABELS[id] ?? id.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

export default function ConsultationDetailsScreen({
  navigation,
  route,
}: ScreenProps<'ConsultationDetails'>) {
  const insets = useSafeAreaInsets();
  const { getAppointment, loadAppointment, complete } = usePractice();
  const actions = useAppointmentActions();
  const a = getAppointment(route.params.appointmentId);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  // details carry the patient's history, files and note
  useEffect(() => {
    loadAppointment(route.params.appointmentId).catch(e => setLoadError(errorMessage(e)));
  }, [loadAppointment, route.params.appointmentId]);

  if (!a) {
    return (
      <View style={[styles.root, styles.center]}>
        {loadError ? <Text style={styles.meta}>{loadError}</Text> : <ActivityIndicator color={colors.primary} />}
      </View>
    );
  }
  const p = a.patient;
  const patientMeta = [p.gender, p.age != null ? `${p.age} yrs` : null].filter(Boolean).join(', ');
  const noteSubmitted = a.noteStatus === 'submitted' || !!a.note?.submittedAt;
  const noteStarted = a.noteStatus === 'draft' || !!a.note;

  const rows: { icon: IconName; label: string; value: string }[] = [
    { icon: 'calendar', label: 'Appointment Date', value: formatDate(a.start) },
    { icon: 'clock', label: 'Time', value: formatRange(a) },
    {
      icon: a.mode === 'video' ? 'video' : 'location',
      label: 'Mode',
      value: MODE_LABEL[a.mode],
    },
    { icon: 'document', label: 'Booking ID', value: a.code },
    ...(a.previousStart
      ? [{ icon: 'calendar' as IconName, label: 'Rescheduled from', value: `${formatDate(a.previousStart)}` }]
      : []),
    {
      icon: 'coins',
      label: 'Consultation Fee',
      value: `${formatRM(a.fee)} (Paid) · You receive ${formatRM(a.earning)}`,
    },
    { icon: 'stethoscope', label: 'Area of consultation', value: a.area },
    {
      icon: 'document',
      label: 'Notes',
      value: a.notes || 'No notes from the patient.',
    },
    ...(a.status === 'declined' && a.cancelReason
      ? [{ icon: 'info' as IconName, label: 'Cancellation reason', value: a.cancelReason }]
      : []),
  ];

  // the patient's health profile (from their app) and earlier visits with you
  const health: { label: string; value: string }[] = [
    { label: 'Conditions', value: [...p.conditions.map(label), p.otherCondition].filter(Boolean).join(', ') },
    { label: 'Goals', value: p.goals.map(label).join(', ') },
    { label: 'Food preferences', value: p.foodPreferences.map(label).join(', ') },
    {
      label: 'Height / Weight',
      value: [p.heightCm && `${p.heightCm} cm`, p.weightKg && `${p.weightKg} kg`].filter(Boolean).join(' · '),
    },
    { label: 'City', value: p.city ?? '' },
  ].filter(h => !!h.value);

  const start = () => {
    if (a.mode === 'video') {
      navigation.navigate('VideoCall', { appointmentId: a.id });
    } else {
      // in person: the session happens at the clinic — mark it done and write the note
      setStarting(true);
      complete(a.id)
        .then(() => navigation.replace('DietitianNote', { appointmentId: a.id }))
        .catch(e => appAlert('Could not complete', errorMessage(e), undefined, { tone: 'warning' }))
        .finally(() => setStarting(false));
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
            {!!patientMeta && <Text style={styles.meta}>{patientMeta}</Text>}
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

        {health.length > 0 && (
          <Card style={styles.rows}>
            <Text style={styles.cardTitle}>Patient Health Profile</Text>
            {health.map((h, i) => (
              <View key={h.label} style={[styles.healthRow, i < health.length - 1 && styles.divider]}>
                <Text style={styles.rowLabel}>{h.label}</Text>
                <Text style={styles.rowValue}>{h.value}</Text>
              </View>
            ))}
          </Card>
        )}

        {!!p.pastVisits?.length && (
          <Card style={styles.rows}>
            <Text style={styles.cardTitle}>Past Visits ({p.pastVisits.length})</Text>
            {p.pastVisits.map((v, i) => (
              <View key={`${v.id}-${i}`} style={[styles.healthRow, i < p.pastVisits!.length - 1 && styles.divider]}>
                <Text style={styles.rowValue}>
                  {formatDate(v.date)}
                  {v.area ? ` · ${v.area}` : ''}
                </Text>
                <Text style={styles.rowLabel}>
                  {[v.weight != null && `${v.weight} kg`, v.diagnosis, v.noteStatus !== 'submitted' && 'No note']
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              </View>
            ))}
          </Card>
        )}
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
            loading={starting}
          />
        )}
        {a.status === 'completed' && !noteSubmitted && (
          <PrimaryButton
            title={noteStarted ? 'Continue Dietitian Note' : 'Write Dietitian Note'}
            onPress={() =>
              navigation.navigate('DietitianNote', { appointmentId: a.id })
            }
          />
        )}
        {a.status === 'completed' && noteSubmitted && (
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
  center: { alignItems: 'center', justifyContent: 'center', padding: 24 },
  cardTitle: { fontFamily: fonts.bold, fontSize: 15, color: colors.primary, marginBottom: 4 },
  healthRow: { paddingVertical: 10, gap: 2 },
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
