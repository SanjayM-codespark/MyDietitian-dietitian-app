import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { SafeAreaView } from 'react-native-safe-area-context';
import OnboardingHeader from '../components/OnboardingHeader';
import PrimaryButton from '../components/PrimaryButton';
import SelectField from '../components/SelectField';
import { Registration, useRegistration } from '../context/RegistrationContext';
import { ME } from '../data/practice';
import { ScreenProps } from '../navigation/types';
import { colors, fonts, radius, spacing } from '../theme';

// The Figma lists the first three of each; the rest are sensible additions.
const EXPERTISE = [
  'Clinical Nutrition',
  'Weight Management',
  'Diabetes Nutrition',
  'Sports Nutrition',
  'Renal Nutrition',
  'PCOS',
  'Heart Health',
  'Child Nutrition',
];
const EXPERIENCE = ['Less than 1 year', '1-2 years', '2-5 years', '5-10 years', '10+ years'];
const LANGUAGES = ['Malay', 'English', 'Chinese', 'Tamil'];

type Field = 'expertise' | 'experience' | 'languages';

type Form = Pick<Registration, 'fullName' | 'expertise' | 'experience' | 'languages' | 'fee'>;

// Edit Profile without having gone through sign-up (e.g. after logging in): TODO load from the API
const DEMO_PROFILE: Form = {
  fullName: ME.name,
  expertise: ['Renal Nutrition', 'Diabetes Nutrition'],
  experience: '5-10 years',
  languages: ['Malay', 'English'],
  fee: '150',
};

export default function ProfessionalProfileScreen({ navigation, route }: ScreenProps<'ProfessionalProfile'>) {
  const { registration, update: commit } = useRegistration();
  const editing = route.params?.mode === 'edit';
  // edits stay local until Continue / Save Changes
  const [r, setForm] = useState<Form>(() =>
    editing && !registration.fullName.trim() ? DEMO_PROFILE : registration,
  );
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

  const submit = () => {
    commit(r);
    if (editing) {
      // TODO: save the profile with the API
      navigation.goBack();
    } else {
      // TODO: submit registration + documents to the API
      navigation.reset({ index: 0, routes: [{ name: 'VerificationPending' }] });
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
              onChangeText={t => update({ fee: t.replace(/[^0-9]/g, '').slice(0, 4) })}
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
        </KeyboardAwareScrollView>

        <View style={styles.footer}>
          <PrimaryButton
            title={editing ? 'Save Changes' : 'Continue'}
            withArrow
            disabled={!canContinue}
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
