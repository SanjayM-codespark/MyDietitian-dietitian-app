import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { SafeAreaView } from 'react-native-safe-area-context';
import OnboardingHeader from '../components/OnboardingHeader';
import PrimaryButton from '../components/PrimaryButton';
import SelectField from '../components/SelectField';
import { errorMessage, isApiError } from '../api/client';
import { submitRegistration } from '../api/dietitian';
import { appAlert } from '../components/AppAlert';
import { Registration, useRegistration } from '../context/RegistrationContext';
import { routeForStep, useSession } from '../context/SessionContext';
import { useOptions } from '../hooks/useOptions';
import { ScreenProps } from '../navigation/types';
import { colors, fonts, radius, spacing } from '../theme';

type Field = 'expertise' | 'experience' | 'languages' | 'gender';

const GENDERS = ['Female', 'Male'];

type Form = Omit<Registration, 'contact' | 'documents'>;

/** Plain labelled input in the form's style. */
function TextBox({
  value,
  onChange,
  placeholder,
  multiline,
  editable = true,
  ...rest
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  multiline?: boolean;
  editable?: boolean;
} & Pick<TextInputProps, 'keyboardType' | 'autoCapitalize'>) {
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      value={value}
      onChangeText={onChange}
      placeholder={placeholder}
      placeholderTextColor={colors.placeholder}
      multiline={multiline}
      editable={editable}
      textAlignVertical={multiline ? 'top' : 'center'}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={[
        styles.input,
        multiline && styles.multiline,
        (focused || !!value) && styles.inputActive,
        focused && styles.inputFocused,
        !editable && styles.inputLocked,
      ]}
      {...rest}
    />
  );
}

export default function ProfessionalProfileScreen({ navigation, route }: ScreenProps<'ProfessionalProfile'>) {
  const { registration, update: commit } = useRegistration();
  const { user, saveProfile, setUser } = useSession();
  // the MOH licence number can't be changed once the account is approved
  const licenceLocked = user?.verification.status === 'approved' && !!user.profile.moh_license_no;
  const { expertise: EXPERTISE, experience: EXPERIENCE, languages: LANGUAGES } = useOptions();
  const editing = route.params?.mode === 'edit';
  // edits stay local until Continue / Save Changes
  const [r, setForm] = useState<Form>(registration);
  const [saving, setSaving] = useState(false);
  const update = (patch: Partial<Form>) => setForm(prev => ({ ...prev, ...patch }));
  const [open, setOpen] = useState<Field | null>(null);
  const [nameFocused, setNameFocused] = useState(false);
  const [feeFocused, setFeeFocused] = useState(false);

  const toggle = (f: Field) => setOpen(prev => (prev === f ? null : f));

  const fee = Number(r.fee);
  const canContinue =
    r.fullName.trim().length > 1 &&
    r.expertise.length > 0 &&
    !!r.experience &&
    r.languages.length > 0 &&
    fee > 0;

  const submit = async () => {
    if (saving) {
      return;
    }
    setSaving(true);
    try {
      // PUT /me, then (sign-up only) POST /me/submit → admin review
      const num = (v: string) => (v ? Number(v) : undefined);
      const txt = (v: string) => v.trim() || undefined;
      await saveProfile({
        full_name: r.fullName.trim(),
        expertise: r.expertise,
        experience: r.experience ?? undefined,
        languages: r.languages,
        fee,
        fee_in_person: num(r.feeInPerson),
        title: txt(r.title),
        gender: r.gender ?? undefined,
        moh_license_no: licenceLocked ? undefined : txt(r.mohLicenseNo),
        bio: txt(r.bio),
        education: txt(r.education),
        clinic: txt(r.clinic),
        city: txt(r.city),
        state: txt(r.state),
        email: txt(r.email),
      });
      commit(r);
      if (editing) {
        navigation.goBack();
      } else {
        const { user: submitted } = await submitRegistration();
        setUser(submitted);
        navigation.reset({ index: 0, routes: [{ name: routeForStep(submitted.next_step) }] });
      }
    } catch (e) {
      const msg = isApiError(e) ? Object.values(e.errors)[0]?.[0] ?? e.message : errorMessage(e);
      appAlert(editing ? 'Could not save your profile' : 'Could not submit your registration', msg, undefined, {
        tone: 'warning',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.flex}>
        <OnboardingHeader
          title={editing ? 'Edit Profile' : 'Professional Profile'}
          subtitle="Tell us about your expertise and practice."
        />

        <KeyboardAwareScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          bottomOffset={24}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.label}>Full Name*</Text>
          <TextInput
            value={r.fullName}
            onChangeText={t => update({ fullName: t })}
            placeholder="Enter your full legal name."
            placeholderTextColor={colors.placeholder}
            autoCapitalize="words"
            textContentType="name"
            returnKeyType="done"
            onFocus={() => {
              setNameFocused(true);
              setOpen(null);
            }}
            onBlur={() => setNameFocused(false)}
            style={[styles.input, (nameFocused || !!r.fullName) && styles.inputActive, nameFocused && styles.inputFocused]}
          />

          <Text style={styles.label}>Expertise Areas*</Text>
          <SelectField
            accessibilityLabel="Expertise areas"
            options={EXPERTISE}
            value={r.expertise}
            onChange={v => update({ expertise: v })}
            multiple
            open={open === 'expertise'}
            onToggle={() => toggle('expertise')}
          />

          <Text style={styles.label}>Years of Experience*</Text>
          <SelectField
            accessibilityLabel="Years of experience"
            options={EXPERIENCE}
            value={r.experience ? [r.experience] : []}
            onChange={v => update({ experience: v[0] ?? null })}
            open={open === 'experience'}
            onToggle={() => toggle('experience')}
          />

          <Text style={styles.label}>Languages*</Text>
          <SelectField
            accessibilityLabel="Languages"
            options={LANGUAGES}
            value={r.languages}
            onChange={v => update({ languages: v })}
            multiple
            open={open === 'languages'}
            onToggle={() => toggle('languages')}
          />

          <Text style={styles.label}>Consultation Fee (per session)*</Text>
          <View
            style={[styles.feeBox, (feeFocused || !!r.fee) && styles.inputActive, feeFocused && styles.inputFocused]}
          >
            <Text style={styles.rm}>RM</Text>
            <TextInput
              value={r.fee}
              onChangeText={t => update({ fee: t.replace(/[^0-9]/g, '') })}
              placeholder="0"
              placeholderTextColor={colors.placeholder}
              keyboardType="number-pad"
              onFocus={() => {
                setFeeFocused(true);
                setOpen(null);
              }}
              onBlur={() => setFeeFocused(false)}
              style={styles.feeInput}
              accessibilityLabel="Consultation fee in ringgit"
            />
          </View>

          <Text style={styles.label}>In-Person Fee</Text>
          <TextBox
            value={r.feeInPerson}
            onChange={t => update({ feeInPerson: t.replace(/[^0-9]/g, '') })}
            placeholder="RM per in-person session"
            keyboardType="number-pad"
          />

          <Text style={styles.section}>About You</Text>
          <Text style={styles.label}>Title</Text>
          <TextBox value={r.title} onChange={t => update({ title: t })} placeholder="e.g. Clinical Dietitian" />
          <Text style={styles.label}>Gender</Text>
          <SelectField
            accessibilityLabel="Gender"
            options={GENDERS}
            value={r.gender ? [r.gender === 'male' ? 'Male' : 'Female'] : []}
            onChange={v => update({ gender: v[0] === 'Male' ? 'male' : v[0] === 'Female' ? 'female' : null })}
            open={open === 'gender'}
            onToggle={() => toggle('gender')}
          />
          <Text style={styles.label}>MOH Licence Number</Text>
          <TextBox
            value={r.mohLicenseNo}
            onChange={t => update({ mohLicenseNo: t })}
            placeholder="e.g. MAHPC/DT/12345"
            autoCapitalize="characters"
            editable={!licenceLocked}
          />
          {licenceLocked && <Text style={styles.hint}>Locked after approval. Contact support to change it.</Text>}
          <Text style={styles.label}>Bio</Text>
          <TextBox
            value={r.bio}
            onChange={t => update({ bio: t.slice(0, 1000) })}
            placeholder="Tell patients about your approach and experience."
            multiline
          />
          <Text style={styles.label}>Education</Text>
          <TextBox value={r.education} onChange={t => update({ education: t })} placeholder="e.g. BSc (Hons) Dietetics, UKM" />
          <Text style={styles.label}>Clinic / Practice</Text>
          <TextBox value={r.clinic} onChange={t => update({ clinic: t })} placeholder="e.g. Private practice" />
          <View style={styles.pair}>
            <View style={styles.flex}>
              <Text style={styles.label}>City</Text>
              <TextBox value={r.city} onChange={t => update({ city: t })} placeholder="City" />
            </View>
            <View style={styles.flex}>
              <Text style={styles.label}>State</Text>
              <TextBox value={r.state} onChange={t => update({ state: t })} placeholder="State" />
            </View>
          </View>
          <Text style={styles.label}>Email</Text>
          <TextBox
            value={r.email}
            onChange={t => update({ email: t })}
            placeholder="you@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </KeyboardAwareScrollView>

        <View style={styles.footer}>
          <PrimaryButton
            title={editing ? 'Save Changes' : 'Continue'}
            withArrow
            disabled={!canContinue}
            loading={saving}
            onPress={submit}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { paddingHorizontal: spacing.screen, paddingBottom: 24 },
  label: { marginTop: 18, marginBottom: 10, fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  section: { marginTop: 28, fontFamily: fonts.bold, fontSize: 17, color: colors.primary },
  hint: { marginTop: 6, fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted },
  multiline: { height: 110, paddingTop: 14 },
  inputLocked: { backgroundColor: colors.track, color: colors.textSoft },
  pair: { flexDirection: 'row', gap: 12 },
  input: {
    height: 54,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 15,
    fontFamily: fonts.medium,
    fontSize: 15,
    color: colors.text,
  },
  inputActive: { borderColor: colors.borderStrong },
  inputFocused: { borderColor: colors.primary },
  feeBox: {
    height: 54,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rm: { fontFamily: fonts.semiBold, fontSize: 15, color: colors.textSoft },
  feeInput: {
    flex: 1,
    height: '100%',
    fontFamily: fonts.medium,
    fontSize: 15,
    color: colors.text,
    paddingVertical: 0,
  },
  footer: { paddingHorizontal: spacing.screen, paddingTop: 8, paddingBottom: 8 },
});
