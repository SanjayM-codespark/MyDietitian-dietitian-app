import React, { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { errorCodes, isErrorWithCode, pick, types } from '@react-native-documents/picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from '../components/Icon';
import PrimaryButton from '../components/PrimaryButton';
import { DocKey, UploadedDoc, useRegistration } from '../context/RegistrationContext';
import { ScreenProps } from '../navigation/types';
import { colors, fonts, spacing } from '../theme';
import { appAlert } from '../components/AppAlert';

const MAX_MB = 10;

const DOCS: { key: DocKey; title: string; hint: string }[] = [
  {
    key: 'certificate',
    title: 'MOH-approved\nAllied Health Certificate',
    hint: 'e.g. Dietitian / Nutritionist Certificate',
  },
  { key: 'identity', title: 'Identity Proof\n(IC / Passport)', hint: 'National ID or Passport' },
];

const formatSize = (bytes: number) =>
  bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

export default function IdentityVerificationScreen({ navigation }: ScreenProps<'IdentityVerification'>) {
  const { registration, setDocument } = useRegistration();
  const [busy, setBusy] = useState<DocKey | null>(null);
  const docs = registration.documents;

  const upload = async (key: DocKey) => {
    try {
      setBusy(key);
      const [file] = await pick({ type: [types.pdf, types.images] });
      const size = file.size ?? 0;
      if (size > MAX_MB * 1024 * 1024) {
        appAlert('File too large', `Please choose a file under ${MAX_MB} MB.`, undefined, { tone: 'warning' });
        return;
      }
      const doc: UploadedDoc = {
        uri: file.uri,
        name: file.name ?? 'Document',
        size,
        type: file.type ?? null,
      };
      // TODO: upload to the API; for now the file stays on the device until sign-up is submitted
      setDocument(key, doc);
    } catch (e) {
      if (!(isErrorWithCode(e) && e.code === errorCodes.OPERATION_CANCELED)) {
        appAlert('Could not open the file', 'Please try again with a PDF, JPG or PNG file.', undefined, { tone: 'warning' });
      }
    } finally {
      setBusy(null);
    }
  };

  const complete = DOCS.every(d => !!docs[d.key]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.flex}>
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={12}
          style={styles.back}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Icon name="arrowLeft" size={26} strokeWidth={2.2} color={colors.text} />
        </Pressable>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Text style={styles.title}>Identity Verification</Text>
          <Text style={styles.subtitle}>Verify your identity to ensure a trusted{'\n'}and safe platform.</Text>

          {DOCS.map(d => {
            const doc = docs[d.key];
            return (
              <View key={d.key} style={styles.card}>
                <View style={styles.row}>
                  <View style={styles.iconBox}>
                    <Icon name="certificate" size={24} strokeWidth={1.7} color={colors.primary} />
                  </View>
                  <View style={styles.flex}>
                    <Text style={styles.docTitle}>
                      {d.title}
                      <Text style={styles.required}>*</Text>
                    </Text>
                    <Text style={styles.docHint}>{d.hint}</Text>
                  </View>
                  <Pressable
                    onPress={() => upload(d.key)}
                    disabled={!!busy}
                    style={({ pressed }) => [styles.uploadBtn, pressed && styles.pressed]}
                    accessibilityRole="button"
                    accessibilityLabel={`${doc ? 'Replace' : 'Upload'} ${d.title.replace('\n', ' ')}`}
                  >
                    {busy === d.key ? (
                      <ActivityIndicator size="small" color={colors.primary} />
                    ) : (
                      <>
                        <Icon name="upload" size={15} strokeWidth={2} color={colors.primary} />
                        <Text style={styles.uploadText}>{doc ? 'Replace' : 'Upload'}</Text>
                      </>
                    )}
                  </Pressable>
                </View>

                {doc && (
                  <View style={styles.file}>
                    <View style={styles.fileCheck}>
                      <Icon name="check" size={11} strokeWidth={3} color={colors.white} />
                    </View>
                    <Text style={styles.fileName} numberOfLines={1}>
                      {doc.name}
                    </Text>
                    <Text style={styles.fileSize}>{formatSize(doc.size)}</Text>
                    <Pressable
                      onPress={() => setDocument(d.key, undefined)}
                      hitSlop={10}
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${doc.name}`}
                    >
                      <Icon name="close" size={16} strokeWidth={2.2} color={colors.textSoft} />
                    </Pressable>
                  </View>
                )}
              </View>
            );
          })}
        </ScrollView>

        <View style={styles.footer}>
          <View style={styles.info}>
            <Icon name="info" size={20} strokeWidth={1.7} color={colors.text} />
            <Text style={styles.infoText}>
              Supported formats: PDF, JPG, PNG{'\n'}(Max {MAX_MB} MB each)
            </Text>
          </View>
          <PrimaryButton
            title="Continue"
            withArrow
            disabled={!complete}
            onPress={() => navigation.navigate('ProfessionalProfile')}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  back: { alignSelf: 'flex-start', marginLeft: spacing.screen, marginTop: 12, marginBottom: 28 },
  content: { paddingHorizontal: spacing.screen, paddingBottom: 24 },
  title: {
    fontFamily: fonts.heading,
    fontSize: 28,
    textAlign: 'center',
    color: colors.primary,
    letterSpacing: -0.3,
  },
  subtitle: {
    marginTop: 6,
    marginBottom: 32,
    fontFamily: fonts.regular,
    fontSize: 14.5,
    lineHeight: 20,
    textAlign: 'center',
    color: colors.textBody,
  },
  card: {
    marginBottom: 14,
    padding: 14,
    borderRadius: 14,
    backgroundColor: colors.surface,
    shadowColor: '#0B1F14',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: colors.limeTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docTitle: { fontFamily: fonts.bold, fontSize: 12.5, lineHeight: 17, color: colors.text },
  required: { color: colors.danger },
  docHint: { marginTop: 2, fontFamily: fonts.regular, fontSize: 11.5, lineHeight: 15, color: colors.textSoft },
  uploadBtn: {
    minWidth: 92,
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1.3,
    borderColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  pressed: { opacity: 0.6 },
  uploadText: { fontFamily: fonts.bold, fontSize: 13, color: colors.primary },
  file: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F1FAE4',
  },
  fileCheck: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fileName: { flex: 1, fontFamily: fonts.semiBold, fontSize: 12.5, color: colors.text },
  fileSize: { fontFamily: fonts.regular, fontSize: 11.5, color: colors.textSoft },
  footer: { paddingHorizontal: spacing.screen, paddingTop: 8, paddingBottom: 8, gap: 20 },
  info: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#EEF6E4',
  },
  infoText: { flex: 1, fontFamily: fonts.regular, fontSize: 12, lineHeight: 16, color: colors.textSoft },
});
