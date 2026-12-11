import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { errorMessage } from '../api/client';
import Card from '../components/Card';
import {
  FileRow,
  mergeFiles,
  useDocumentPicker,
} from '../components/Documents';
import Icon, { IconName } from '../components/Icon';
import PrimaryButton from '../components/PrimaryButton';
import { usePractice } from '../context/PracticeContext';
import {
  endOf,
  formatDuration,
  formatShortDate,
  formatTime,
  SharedFile,
} from '../data/practice';
import { ScreenProps } from '../navigation/types';
import { colors, fonts } from '../theme';
import { appAlert } from '../components/AppAlert';

function Meta({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={styles.meta}>
      <View style={styles.metaIcon}>
        <Icon name={icon} size={17} strokeWidth={1.8} color={colors.text} />
      </View>
      <Text style={styles.metaText}>{text}</Text>
    </View>
  );
}

const MESSAGE_MAX = 500;

export default function ConsultationCompletedScreen({
  navigation,
  route,
}: ScreenProps<'ConsultationCompleted'>) {
  const insets = useSafeAreaInsets();
  const { getAppointment, shareWithPatient } = usePractice();
  const a = getAppointment(route.params.appointmentId);
  // what's already shared, else the meal plan + education files attached in the note
  const [files, setFiles] = useState<SharedFile[]>(() =>
    a?.sharedFiles?.length
      ? a.sharedFiles
      : [...(a?.note?.mealPlanFiles ?? []), ...(a?.note?.educationFiles ?? [])],
  );
  const [sharing, setSharing] = useState(false);
  const [message, setMessage] = useState(a?.sharedNote ?? '');
  const { picking, pickDocuments } = useDocumentPicker();

  if (!a) {
    return null;
  }
  const p = a.patient;

  const toAppointments = () =>
    navigation.navigate('Main', {
      screen: 'Appointments',
      params: { tab: 'completed' },
    });

  const upload = async () => {
    const picked = await pickDocuments();
    setFiles(prev => mergeFiles(prev, picked));
  };

  // new files are uploaded first, then POST share sends them all to the patient
  const share = async () => {
    setSharing(true);
    try {
      await shareWithPatient(a.id, files, message);
      appAlert(
        'Shared with patient',
        `${p.name} can now see the documents in their app.`,
        [{ text: 'Done', onPress: toAppointments }],
        { tone: 'success' },
      );
    } catch (e) {
      appAlert('Could not share the documents', errorMessage(e), undefined, { tone: 'warning' });
    } finally {
      setSharing(false);
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAwareScrollView
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        style={styles.flex}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.banner}>
          <View style={styles.bannerCheck}>
            <Icon name="check" size={22} strokeWidth={3} color={colors.white} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.bannerTitle}>Consultation Completed</Text>
            <Text style={styles.bannerText}>
              Your consultation with {p.name} has been completed.
            </Text>
          </View>
        </View>

        <Card>
          <View style={styles.patient}>
            <Image source={p.avatar} style={styles.avatar} />
            <View>
              <Text style={styles.name}>{p.name}</Text>
              <Text style={styles.sub}>
                {[p.gender, p.age != null ? `${p.age} yrs` : null].filter(Boolean).join(', ')}
              </Text>
            </View>
          </View>
          <View style={styles.metaRow}>
            <Meta icon="calendar" text={formatShortDate(a.start)} />
            <Meta
              icon="clock"
              text={`${formatTime(a.start)} -\n${formatTime(endOf(a))}`}
            />
            <Meta
              icon={a.mode === 'video' ? 'video' : 'location'}
              text={
                a.callSeconds != null
                  ? `Duration\n${formatDuration(a.callSeconds)}`
                  : 'In-Person'
              }
            />
          </View>
        </Card>

        <Card>
          <Text style={styles.cardTitle}>Share Documents</Text>
          <Text style={styles.cardText}>
            Upload and share the meal plan, diet notes or recommendations with
            the patient.
          </Text>
          {files.map(f => (
            <View key={f.uri} style={styles.fileGap}>
              <FileRow
                file={f}
                onRemove={() =>
                  setFiles(prev => prev.filter(x => x.uri !== f.uri))
                }
              />
            </View>
          ))}
          <Pressable
            onPress={upload}
            disabled={picking}
            style={({ pressed }) => [styles.upload, pressed && styles.pressed]}
            accessibilityRole="button"
          >
            {picking ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <>
                <Icon
                  name="upload"
                  size={18}
                  strokeWidth={2}
                  color={colors.primary}
                />
                <Text style={styles.uploadText}>
                  {files.length ? 'Upload Again' : 'Upload Documents'}
                </Text>
              </>
            )}
          </Pressable>

          <Text style={styles.messageLabel}>
            Message to patient <Text style={styles.optional}>(optional)</Text>
          </Text>
          <TextInput
            value={message}
            onChangeText={t => setMessage(t.slice(0, MESSAGE_MAX))}
            placeholder="e.g. Please follow this meal plan for 2 weeks."
            placeholderTextColor={colors.placeholder}
            multiline
            textAlignVertical="top"
            style={styles.message}
          />
        </Card>
      </KeyboardAwareScrollView>

      <View
        style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}
      >
        <PrimaryButton
          title="Share with patient"
          disabled={!files.length}
          loading={sharing}
          onPress={share}
        />
        <Pressable
          onPress={toAppointments}
          hitSlop={8}
          style={styles.later}
          accessibilityRole="button"
        >
          <Text style={styles.laterText}>Do this later</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  messageLabel: { marginTop: 16, marginBottom: 8, fontFamily: fonts.bold, fontSize: 13.5, color: colors.text },
  optional: { fontFamily: fonts.medium, color: colors.textMuted },
  message: {
    minHeight: 88,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.text,
  },
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  pressed: { opacity: 0.7 },
  content: {
    paddingHorizontal: 17,
    paddingTop: 16,
    paddingBottom: 24,
    gap: 14,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#EAF6E1',
  },
  bannerCheck: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.primary },
  bannerText: {
    marginTop: 3,
    fontFamily: fonts.regular,
    fontSize: 13.5,
    lineHeight: 19,
    color: colors.textBody,
  },
  patient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#E6E7E5',
  },
  name: { fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  sub: {
    marginTop: 3,
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.textSoft,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 14,
  },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  metaIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#EEF3EF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaText: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    lineHeight: 14,
    color: colors.text,
  },
  cardTitle: { fontFamily: fonts.bold, fontSize: 17, color: colors.primary },
  cardText: {
    marginTop: 4,
    marginBottom: 12,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textBody,
  },
  fileGap: { marginBottom: 10 },
  upload: {
    height: 48,
    borderRadius: 999,
    borderWidth: 1.3,
    borderColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  uploadText: { fontFamily: fonts.bold, fontSize: 15, color: colors.primary },
  footer: { paddingHorizontal: 17, paddingTop: 12 },
  later: { alignSelf: 'center', marginTop: 12 },
  laterText: {
    fontFamily: fonts.semiBold,
    fontSize: 13.5,
    color: colors.textSoft,
  },
});
