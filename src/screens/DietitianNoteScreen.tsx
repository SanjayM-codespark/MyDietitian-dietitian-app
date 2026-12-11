import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  KeyboardTypeOptions,
  LayoutAnimation,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  KeyboardAwareScrollView,
  KeyboardAwareScrollViewRef,
  KeyboardToolbar,
} from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Polyline } from 'react-native-svg';
import { errorMessage, isApiError } from '../api/client';
import { ApiHistory, getNote, saveNoteDraft, submitNote } from '../api/dietitian';
import { noteBody, toHistory, toNote } from '../api/mappers';
import { appAlert } from '../components/AppAlert';
import {
  FileRow,
  mergeFiles,
  useDocumentPicker,
} from '../components/Documents';
import Icon, { IconName } from '../components/Icon';
import PrimaryButton from '../components/PrimaryButton';
import ScreenHeader from '../components/ScreenHeader';
import SelectField from '../components/SelectField';
import { usePractice } from '../context/PracticeContext';
import {
  bmiOf,
  DietitianNote,
  EMPTY_NOTE,
  FOLLOW_UP_OPTIONS,
  MetricKey,
  PatientHistory,
  SharedFile,
} from '../data/practice';
import { ScreenProps } from '../navigation/types';
import { colors, fonts } from '../theme';

/*
 * Dietitian Note — the clinical note written after a consultation, in three steps:
 *   1. assessment: anthropometric, biochemical, food intake, physical findings, diagnosis (PES)
 *   2. intervention: prescription, dietary plan, meal plan upload, education
 *   3. monitoring & evaluation: SMART goals, progress trends, next appointment
 * Leaving early keeps a draft on the appointment.
 */

const TEXT_MAX = 500;
const SECTION_TINT = '#EAF6DF';
const UPLOAD_BORDER = '#8CC46A';
const UPLOAD_BG = '#F6FBF1';
const TREND = '#3E9B4F';

type Step = 1 | 2 | 3;
type SectionKey = 'anthro' | 'bio' | 'food' | 'physical' | 'diagnosis';

// ---------- small building blocks ----------

function Section({
  title,
  required,
  open,
  onToggle,
  children,
}: {
  title: string;
  required?: boolean;
  open: boolean;
  onToggle: () => void;
  children?: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <Pressable
        onPress={onToggle}
        style={[styles.sectionHead, open && styles.sectionHeadOpen]}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
      >
        <Text style={styles.sectionTitle}>
          {title}
          {required && <Text style={styles.star}> *</Text>}
        </Text>
        <Icon
          name={open ? 'chevronUp' : 'chevronDown'}
          size={18}
          strokeWidth={2.2}
          color={colors.text}
        />
      </Pressable>
      {open && <View style={styles.sectionBody}>{children}</View>}
    </View>
  );
}

function Label({ text, required }: { text: string; required?: boolean }) {
  return (
    // one line, so side-by-side fields keep their boxes aligned
    <Text style={styles.label} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
      {text}
      {required && <Text style={styles.star}> *</Text>}
    </Text>
  );
}

function NumberBox({
  value,
  onChange,
  placeholder,
  editable = true,
  keyboardType = 'decimal-pad',
  label,
}: {
  value: string;
  onChange?: (v: string) => void;
  placeholder?: string;
  editable?: boolean;
  keyboardType?: KeyboardTypeOptions;
  label: string;
}) {
  return (
    <TextInput
      value={value}
      // digits and one decimal point only
      onChangeText={t =>
        onChange?.(t.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1'))
      }
      placeholder={placeholder}
      placeholderTextColor={colors.placeholder}
      keyboardType={keyboardType}
      editable={editable}
      maxLength={6}
      style={[styles.numberBox, !editable && styles.numberBoxLocked]}
      accessibilityLabel={label}
    />
  );
}

function NoteBox({
  value,
  onChange,
  placeholder,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  label: string;
}) {
  return (
    <View style={styles.noteBox}>
      <TextInput
        value={value}
        onChangeText={t => onChange(t.slice(0, TEXT_MAX))}
        placeholder={placeholder}
        placeholderTextColor={colors.placeholder}
        multiline
        maxLength={TEXT_MAX}
        textAlignVertical="top"
        style={styles.note}
        accessibilityLabel={label}
      />
      <Text style={styles.counter}>
        {value.length}/{TEXT_MAX}
      </Text>
    </View>
  );
}

/** Picked files are uploaded straight away (POST files) and deleted on × (DELETE file). */
function UploadBox({
  files,
  onChange,
  label,
  upload,
  remove,
}: {
  files: SharedFile[];
  onChange: (files: SharedFile[]) => void;
  label: string;
  upload: (file: SharedFile) => Promise<SharedFile>;
  remove: (file: SharedFile) => Promise<void>;
}) {
  const { picking: choosing, pickDocuments } = useDocumentPicker();
  const [busy, setBusy] = useState(false);
  const picking = choosing || busy;

  const add = async () => {
    const picked = await pickDocuments();
    if (!picked.length) {
      return;
    }
    setBusy(true);
    try {
      const saved: SharedFile[] = [];
      for (const f of picked) {
        saved.push(await upload(f));
      }
      onChange(mergeFiles(files, saved));
    } catch (e) {
      appAlert('Could not upload the file', isApiError(e) ? e.field('file') ?? e.message : errorMessage(e), undefined, {
        tone: 'warning',
      });
    } finally {
      setBusy(false);
    }
  };

  const drop = async (f: SharedFile) => {
    setBusy(true);
    try {
      await remove(f);
      onChange(files.filter(x => (f.id ? x.id !== f.id : x.uri !== f.uri)));
    } catch (e) {
      appAlert('Could not remove the file', errorMessage(e), undefined, { tone: 'warning' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.uploadWrap}>
      {files.map(f => (
        <FileRow key={f.id ?? f.uri} file={f} onRemove={() => drop(f)} />
      ))}
      <Pressable
        onPress={add}
        disabled={picking}
        style={({ pressed }) => [styles.upload, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={`Upload ${label}`}
      >
        {picking ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <>
            <Icon
              name="upload"
              size={18}
              strokeWidth={1.9}
              color={colors.text}
            />
            <Text style={styles.uploadText}>
              {files.length ? 'Upload More' : 'Upload'}
            </Text>
          </>
        )}
      </Pressable>
    </View>
  );
}

/** "▼ -2.8 kg" — down is an improvement for every tracked measure */
function Badge({
  delta,
  unit,
  digits,
}: {
  delta: number[];
  unit: string;
  digits: number;
}) {
  const main = delta[0];
  if (delta.every(d => Math.abs(d) < 10 ** -digits / 2)) {
    return (
      <View style={[styles.badge, styles.badgeFlat]}>
        <Text style={[styles.badgeText, styles.badgeTextFlat]}>No change</Text>
      </View>
    );
  }
  const up = main > 0;
  const text = delta
    .map(d => `${d > 0 ? '+' : ''}${d.toFixed(digits)}`)
    .join(' / ');
  return (
    <View style={[styles.badge, up && styles.badgeUp]}>
      <Text style={[styles.badgeText, up && styles.badgeTextUp]}>
        {up ? '▲' : '▼'} {text}
        {unit ? ` ${unit}` : ''}
      </Text>
    </View>
  );
}

function Sparkline({ values, width }: { values: number[]; width: number }) {
  const H = 22;
  const PAD = 4;
  if (values.length < 2) {
    return <View style={{ height: H }} />;
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => ({
    x: PAD + (i * (width - PAD * 2)) / (values.length - 1),
    y: PAD + (1 - (v - min) / span) * (H - PAD * 2),
  }));
  return (
    <Svg width={width} height={H}>
      <Polyline
        points={pts.map(p => `${p.x},${p.y}`).join(' ')}
        fill="none"
        stroke={TREND}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      {pts.map((p, i) => (
        <Circle key={i} cx={p.x} cy={p.y} r={2.6} fill={TREND} />
      ))}
    </Svg>
  );
}

type Trend = {
  key: string;
  icon: IconName;
  label: string;
  unit: string;
  digits: number;
  metrics: MetricKey[]; // blood pressure tracks two numbers
};

const TRENDS: Trend[] = [
  {
    key: 'weight',
    icon: 'weight',
    label: 'Weight',
    unit: 'kg',
    digits: 1,
    metrics: ['weight'],
  },
  {
    key: 'waist',
    icon: 'waist',
    label: 'Waist Circumference',
    unit: 'cm',
    digits: 0,
    metrics: ['waist'],
  },
  {
    key: 'chol',
    icon: 'diabetesDrop',
    label: 'Total Cholesterol',
    unit: 'mg/dL',
    digits: 0,
    metrics: ['cholesterol'],
  },
  {
    key: 'glucose',
    icon: 'shield',
    label: 'Blood Glucose',
    unit: 'mg/dL',
    digits: 0,
    metrics: ['glucose'],
  },
  {
    key: 'bp',
    icon: 'heart',
    label: 'Blood Pressure',
    unit: 'mmHg',
    digits: 0,
    metrics: ['bpSystolic', 'bpDiastolic'],
  },
];

function TrendRow({
  trend,
  note,
  history,
  width,
}: {
  trend: Trend;
  note: DietitianNote;
  history: Partial<Record<MetricKey, number[]>>;
  width: number;
}) {
  const today = trend.metrics.map(m => parseFloat(note[m]));
  const past = trend.metrics.map(m => history[m] ?? []);
  const hasToday = today.every(v => !isNaN(v));
  const latest = hasToday ? today : past.map(p => p[p.length - 1]);
  const delta =
    hasToday && past.every(p => p.length)
      ? today.map((v, i) => v - past[i][past[i].length - 1])
      : null;
  const value = latest.some(v => v == null || isNaN(v))
    ? '—'
    : `${latest.map(v => v.toFixed(trend.digits)).join(' / ')} ${trend.unit}`;

  return (
    <View style={styles.trend}>
      <View style={styles.trendTop}>
        <View style={styles.trendIcon}>
          <Icon
            name={trend.icon}
            size={17}
            strokeWidth={1.8}
            color={colors.text}
          />
        </View>
        <View style={styles.flex}>
          <Text style={styles.trendLabel}>{trend.label}</Text>
          <Sparkline
            values={[...past[0], ...(hasToday ? [today[0]] : [])]}
            width={width}
          />
        </View>
        <View style={styles.trendRight}>
          <Text style={styles.trendValue}>{value}</Text>
          {delta ? (
            <Badge
              delta={delta}
              unit={trend.metrics.length > 1 ? '' : trend.unit}
              digits={trend.digits}
            />
          ) : (
            <Text style={styles.trendHint}>
              {hasToday ? 'First reading' : 'No reading today'}
            </Text>
          )}
        </View>
      </View>
    </View>
  );
}

// ---------- screen ----------

export default function DietitianNoteScreen({
  navigation,
  route,
}: ScreenProps<'DietitianNote'>) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { getAppointment, loadAppointment, uploadFile, removeFile } = usePractice();
  const a = getAppointment(route.params.appointmentId);
  const appointmentId = route.params.appointmentId;

  const [note, setNote] = useState<DietitianNote>(() => a?.note ?? EMPTY_NOTE);
  // GET note: saved note (or the goal template), follow-up options and the patient's earlier readings
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [history, setHistory] = useState<PatientHistory>({});
  const [checkIns, setCheckIns] = useState<ApiHistory['patient_progress']>([]);
  const [followUps, setFollowUps] = useState<string[]>(FOLLOW_UP_OPTIONS);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    setLoadError(null);
    getNote(appointmentId)
      .then(res => {
        if (!active) {
          return;
        }
        setNote(toNote(res.note, res.template?.goals?.map((g, i) => ({ id: g.id ?? `g${i + 1}`, text: g.text, done: g.done }))));
        setHistory(toHistory(res.history));
        setCheckIns(res.history?.patient_progress ?? []);
        if (res.follow_up_options?.length) {
          setFollowUps(res.follow_up_options);
        }
        setLoaded(true);
      })
      .catch(e => active && setLoadError(errorMessage(e)));
    return () => {
      active = false;
    };
  }, [appointmentId]);
  const [step, setStep] = useState<Step>(1);
  const [open, setOpen] = useState<Record<SectionKey, boolean>>({
    anthro: true,
    bio: true,
    food: true,
    physical: false,
    diagnosis: false,
  });
  const [followUpOpen, setFollowUpOpen] = useState(false);
  const [newGoal, setNewGoal] = useState<string | null>(null); // null = "Add Goal" button showing
  const scroll = useRef<KeyboardAwareScrollViewRef>(null);

  const set =
    <K extends keyof DietitianNote>(key: K) =>
    (value: DietitianNote[K]) =>
      setNote(prev => ({ ...prev, [key]: value }));

  const goTo = (s: Step) => {
    setStep(s);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  const leave = () =>
    appAlert(
      'Leave the note?',
      'Your progress is saved as a draft. You can finish it from the consultation details.',
      [
        { text: 'Keep Writing', style: 'cancel' },
        {
          text: 'Leave',
          onPress: async () => {
            if (!loaded) {
              navigation.goBack();
              return;
            }
            // PUT note — saved as a draft
            setSaving(true);
            try {
              await saveNoteDraft(appointmentId, noteBody(note));
              loadAppointment(appointmentId).catch(() => {});
              navigation.goBack();
            } catch (e) {
              appAlert('Could not save the draft', errorMessage(e), undefined, { tone: 'warning' });
            } finally {
              setSaving(false);
            }
          },
        },
      ],
    );

  const back = () => (step > 1 ? goTo((step - 1) as Step) : leave());

  // Android back button steps back through the form instead of closing it
  const backRef = useRef(back);
  backRef.current = back;
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      backRef.current();
      return true;
    });
    return () => sub.remove();
  }, []);

  if (!a) {
    return null;
  }
  const p = a.patient;
  const bmi = bmiOf(note.weight, note.height);

  const toggle = (k: SectionKey) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpen(prev => ({ ...prev, [k]: !prev[k] }));
  };

  // ----- validation: list what is missing, open the sections that need it -----
  const missingStep1 = () => {
    const miss: { text: string; section: SectionKey }[] = [];
    if (!note.weight) {
      miss.push({ text: 'Weight', section: 'anthro' });
    }
    if (!note.height) {
      miss.push({ text: 'Height', section: 'anthro' });
    }
    if (
      !note.cholesterol &&
      !note.glucose &&
      !(note.bpSystolic && note.bpDiastolic)
    ) {
      miss.push({ text: 'At least one biochemical reading', section: 'bio' });
    }
    if (!note.foodIntake.trim()) {
      miss.push({ text: 'Food intake analysis', section: 'food' });
    }
    return miss;
  };
  const missingStep2 = () =>
    [
      !note.prescription.trim() && 'Nutrition prescription',
      !note.dietaryPlan.trim() && 'Dietary plan',
      !note.education.trim() && 'Nutrition education',
    ].filter(Boolean) as string[];
  const missingStep3 = () =>
    [
      !note.goals.some(g => g.done) && 'Select at least one SMART goal',
      !note.nextAppointment && 'Next appointment date',
    ].filter(Boolean) as string[];

  const blocked = (items: string[]) => {
    appAlert(
      'A few things are missing',
      items.map(i => `• ${i}`).join('\n'),
      undefined,
      { tone: 'warning' },
    );
  };

  const continueFrom1 = (target: Step = 2) => {
    const miss = missingStep1();
    if (miss.length) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setOpen(prev => ({
        ...prev,
        ...Object.fromEntries(miss.map(m => [m.section, true])),
      }));
      blocked(miss.map(m => m.text));
      return;
    }
    if (target === 3 && missingStep2().length) {
      goTo(2);
      blocked(missingStep2());
      return;
    }
    saveQuietly();
    goTo(target);
  };

  const continueFrom2 = () => {
    const miss = missingStep2();
    if (miss.length) {
      blocked(miss);
      return;
    }
    saveQuietly();
    goTo(3);
  };

  // the draft is saved quietly as the dietitian moves between steps
  const saveQuietly = () => {
    saveNoteDraft(a.id, noteBody(note)).catch(() => {});
  };

  const submit = async () => {
    const miss = missingStep3();
    if (miss.length) {
      blocked(miss);
      return;
    }
    setSaving(true);
    try {
      // POST note/submit — the server checks the note is complete
      await submitNote(a.id, noteBody(note));
      await loadAppointment(a.id).catch(() => {});
      navigation.replace('ConsultationCompleted', { appointmentId: a.id });
    } catch (e) {
      if (isApiError(e) && Object.keys(e.errors).length) {
        blocked(Object.values(e.errors).map(m => m[0]));
      } else {
        appAlert('Could not submit the note', errorMessage(e), undefined, { tone: 'warning' });
      }
    } finally {
      setSaving(false);
    }
  };

  const uploadTo = (category: 'meal_plan' | 'education') => (f: SharedFile) => uploadFile(a.id, category, f);
  const removeUpload = (f: SharedFile) => (f.id ? removeFile(a.id, f.id) : Promise.resolve());

  const addGoal = () => {
    const text = (newGoal ?? '').trim();
    if (text) {
      set('goals')([...note.goals, { id: `new-${Date.now()}`, text, done: true }]);
    }
    setNewGoal(null);
  };

  // sparkline sits between the icon and the value column
  const sparkW = Math.max(80, width - 34 - 28 - 38 - 112);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      <ScreenHeader title="Dietitian Note" onBack={back} />
      <Text style={styles.stepText}>
        Step {step} of 3 · {p.name}
      </Text>

      {!loaded ? (
        <View style={styles.loading}>
          {loadError ? (
            <Text style={styles.loadError}>{loadError}</Text>
          ) : (
            <ActivityIndicator color={colors.primary} />
          )}
        </View>
      ) : (
      <KeyboardAwareScrollView
        ref={scroll}
        style={styles.flex}
        contentContainerStyle={styles.content}
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {step === 1 && (
          <>
            <Section
              title="1. Anthropometric Analysis"
              required
              open={open.anthro}
              onToggle={() => toggle('anthro')}
            >
              <View style={styles.pair}>
                <View style={styles.flex}>
                  <Label text="Weight (kg)" required />
                  <NumberBox
                    label="Weight in kilograms"
                    value={note.weight}
                    onChange={set('weight')}
                    placeholder="68.5"
                  />
                </View>
                <View style={styles.flex}>
                  <Label text="Height (cm)" required />
                  <NumberBox
                    label="Height in centimetres"
                    value={note.height}
                    onChange={set('height')}
                    placeholder="162"
                  />
                </View>
              </View>
              <View style={styles.pair}>
                <View style={styles.flex}>
                  <Label text="BMI" />
                  <NumberBox
                    label="BMI, calculated"
                    value={bmi}
                    placeholder="Auto"
                    editable={false}
                  />
                </View>
                <View style={styles.flex}>
                  <Label text="Waist Circumference (cm)" />
                  <NumberBox
                    label="Waist circumference in centimetres"
                    value={note.waist}
                    onChange={set('waist')}
                    placeholder="72.0"
                  />
                </View>
              </View>
              <NoteBox
                label="Anthropometric analysis"
                value={note.anthropometricAnalysis}
                onChange={set('anthropometricAnalysis')}
                placeholder="Enter Analysis..."
              />
            </Section>

            <Section
              title="2. Biochemical Data Analysis"
              required
              open={open.bio}
              onToggle={() => toggle('bio')}
            >
              <Label text="Total Cholesterol (mg/dL)" />
              <NumberBox
                label="Total cholesterol"
                value={note.cholesterol}
                onChange={set('cholesterol')}
                placeholder="178"
              />
              <Label text="Blood Glucose (mg/dL)" />
              <NumberBox
                label="Blood glucose"
                value={note.glucose}
                onChange={set('glucose')}
                placeholder="92"
              />
              <Label text="Blood Pressure (mmHg)" />
              <View style={styles.bp}>
                <View style={styles.flex}>
                  <NumberBox
                    label="Systolic blood pressure"
                    value={note.bpSystolic}
                    onChange={set('bpSystolic')}
                    placeholder="118"
                    keyboardType="number-pad"
                  />
                </View>
                <Text style={styles.slash}>/</Text>
                <View style={styles.flex}>
                  <NumberBox
                    label="Diastolic blood pressure"
                    value={note.bpDiastolic}
                    onChange={set('bpDiastolic')}
                    placeholder="76"
                    keyboardType="number-pad"
                  />
                </View>
              </View>
              <NoteBox
                label="Biochemical analysis"
                value={note.biochemicalAnalysis}
                onChange={set('biochemicalAnalysis')}
                placeholder="Enter Analysis..."
              />
            </Section>

            <Section
              title="3. Food Intake Analysis"
              required
              open={open.food}
              onToggle={() => toggle('food')}
            >
              <NoteBox
                label="Food intake analysis"
                value={note.foodIntake}
                onChange={set('foodIntake')}
                placeholder="e.g. Current intake is high in refined carbs and low in fibre."
              />
            </Section>

            <Section
              title="4. Nutrition-Focused Physical Findings"
              open={open.physical}
              onToggle={() => toggle('physical')}
            >
              <NoteBox
                label="Nutrition-focused physical findings"
                value={note.physicalFindings}
                onChange={set('physicalFindings')}
                placeholder="e.g. Muscle wasting, oedema, skin, hair or nail changes..."
              />
            </Section>

            <Section
              title="5. Diagnosis (PES Statement)"
              open={open.diagnosis}
              onToggle={() => toggle('diagnosis')}
            >
              <NoteBox
                label="Diagnosis, PES statement"
                value={note.diagnosis}
                onChange={set('diagnosis')}
                placeholder="Problem related to Etiology as evidenced by Signs & Symptoms..."
              />
            </Section>

            {/* later steps, reachable from here once step 1 is complete */}
            <Section
              title="6. Intervention"
              open={false}
              onToggle={() => continueFrom1(2)}
            />
            <Section
              title="7. Monitoring & Evaluation"
              open={false}
              onToggle={() => continueFrom1(3)}
            />
          </>
        )}

        {step === 2 && (
          <Section title="6. Intervention" open onToggle={() => {}}>
            <Label text="i. Nutrition Prescription" required />
            <NoteBox
              label="Nutrition prescription"
              value={note.prescription}
              onChange={set('prescription')}
              placeholder="e.g. 1,500 kcal/day, high-protein, moderate-carb, low-fat diet."
            />
            <Label text="ii. Dietary Plan" required />
            <NoteBox
              label="Dietary plan"
              value={note.dietaryPlan}
              onChange={set('dietaryPlan')}
              placeholder="e.g. Include whole grains, lean protein, more vegetables and healthy fats."
            />
            <Label text="iii. Meal Plan (Optional)" />
            <UploadBox
              label="meal plan"
              files={note.mealPlanFiles}
              onChange={set('mealPlanFiles')}
              upload={uploadTo('meal_plan')}
              remove={removeUpload}
            />
            <Label text="iv. Nutrition Education" required />
            <NoteBox
              label="Nutrition education"
              value={note.education}
              onChange={set('education')}
              placeholder="e.g. Educate on portion control, mindful eating and adequate hydration."
            />
            <UploadBox
              label="education material"
              files={note.educationFiles}
              onChange={set('educationFiles')}
              upload={uploadTo('education')}
              remove={removeUpload}
            />
          </Section>
        )}

        {step === 3 && (
          <Section title="7. Monitoring & Evaluation" open onToggle={() => {}}>
            <Label text="i. SMART Goals & Habit Trackers" required />
            <View style={styles.goals}>
              {note.goals.map(g => (
                <View key={g.id} style={styles.goalRow}>
                  <Pressable
                    onPress={() =>
                      set('goals')(
                        note.goals.map(x =>
                          x.id === g.id ? { ...x, done: !x.done } : x,
                        ),
                      )
                    }
                    style={styles.goal}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: g.done }}
                  >
                    <View style={[styles.box, g.done && styles.boxOn]}>
                      {g.done && (
                        <Icon
                          name="check"
                          size={12}
                          strokeWidth={3}
                          color={colors.white}
                        />
                      )}
                    </View>
                    <Text style={styles.goalText}>{g.text}</Text>
                  </Pressable>
                  {!EMPTY_NOTE.goals.some(d => d.id === g.id) && (
                    <Pressable
                      onPress={() =>
                        set('goals')(note.goals.filter(x => x.id !== g.id))
                      }
                      hitSlop={10}
                      accessibilityRole="button"
                      accessibilityLabel={`Remove goal ${g.text}`}
                    >
                      <Icon
                        name="close"
                        size={16}
                        strokeWidth={2.2}
                        color={colors.textMuted}
                      />
                    </Pressable>
                  )}
                </View>
              ))}
            </View>

            {newGoal === null ? (
              <Pressable
                onPress={() => setNewGoal('')}
                style={({ pressed }) => [
                  styles.addGoal,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="button"
              >
                <Icon
                  name="plus"
                  size={16}
                  strokeWidth={2.2}
                  color={colors.text}
                />
                <Text style={styles.addGoalText}>Add Goal</Text>
              </Pressable>
            ) : (
              <View style={styles.newGoal}>
                <TextInput
                  value={newGoal}
                  onChangeText={setNewGoal}
                  placeholder="e.g. Walk 30 minutes after dinner"
                  placeholderTextColor={colors.placeholder}
                  autoFocus
                  maxLength={80}
                  returnKeyType="done"
                  onSubmitEditing={addGoal}
                  style={styles.newGoalInput}
                />
                <Pressable
                  onPress={addGoal}
                  hitSlop={8}
                  accessibilityRole="button"
                >
                  <Text style={styles.newGoalAdd}>
                    {newGoal.trim() ? 'Add' : 'Cancel'}
                  </Text>
                </Pressable>
              </View>
            )}

            <Label text="ii. Progress Tracking" />
            <View style={styles.trends}>
              {TRENDS.map(t => (
                <TrendRow
                  key={t.key}
                  trend={t}
                  note={note}
                  history={history}
                  width={sparkW}
                />
              ))}
            </View>

            {/* what the patient logs weekly in the patient app (history.patient_progress) */}
            {checkIns.length > 0 && (
              <View style={styles.checkIns}>
                <Text style={styles.checkInsTitle}>Patient’s weekly check-ins</Text>
                <View style={[styles.checkInRow, styles.checkInHead]}>
                  {['Week', 'Weight', 'Waist', 'Body fat'].map(h => (
                    <Text key={h} style={[styles.checkInCell, styles.checkInHeadText]}>
                      {h}
                    </Text>
                  ))}
                </View>
                {checkIns.map(c => (
                  <View key={c.week} style={styles.checkInRow}>
                    <Text style={styles.checkInCell}>{c.week}</Text>
                    <Text style={styles.checkInCell}>{c.weight} kg</Text>
                    <Text style={styles.checkInCell}>{c.waist} cm</Text>
                    <Text style={styles.checkInCell}>{c.body_fat}%</Text>
                  </View>
                ))}
              </View>
            )}

            <Label text="iii. Next Appointment Date" required />
            <SelectField
              options={followUps}
              value={note.nextAppointment ? [note.nextAppointment] : []}
              onChange={v => set('nextAppointment')(v[0] ?? '')}
              open={followUpOpen}
              onToggle={() => setFollowUpOpen(o => !o)}
              placeholder="Select follow-up"
              accessibilityLabel="Next appointment"
            />
          </Section>
        )}
      </KeyboardAwareScrollView>
      )}

      <View
        style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}
      >
        {step === 1 ? (
          <PrimaryButton
            title="Save & Continue"
            onPress={() => continueFrom1()}
            disabled={!loaded}
            loading={saving}
          />
        ) : (
          <View style={styles.footerRow}>
            <Pressable
              onPress={back}
              style={({ pressed }) => [
                styles.backBtn,
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
            >
              <Text style={styles.backText}>Back</Text>
            </Pressable>
            <View style={styles.flex}>
              <PrimaryButton
                title={step === 2 ? 'Next' : 'Submit Note'}
                onPress={step === 2 ? continueFrom2 : submit}
                loading={saving}
              />
            </View>
          </View>
        )}
      </View>

      <KeyboardToolbar
        theme={{
          light: {
            primary: colors.primary,
            disabled: colors.placeholder,
            background: colors.surface,
            ripple: colors.track,
          },
          dark: {
            primary: colors.lime,
            disabled: colors.textMuted,
            background: '#1C1C1E',
            ripple: '#333333',
          },
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  checkIns: { marginTop: 14, padding: 12, borderRadius: 12, backgroundColor: '#F6FBF1' },
  checkInsTitle: { marginBottom: 6, fontFamily: fonts.bold, fontSize: 13.5, color: colors.primary },
  checkInRow: { flexDirection: 'row', paddingVertical: 6 },
  checkInHead: { borderBottomWidth: 1, borderBottomColor: colors.border },
  checkInCell: { flex: 1, fontFamily: fonts.medium, fontSize: 12.5, color: colors.text },
  checkInHeadText: { fontFamily: fonts.bold, color: colors.textSoft },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  loadError: { fontFamily: fonts.medium, fontSize: 14, color: colors.textSoft, textAlign: 'center' },
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  pressed: { opacity: 0.7 },
  stepText: {
    paddingHorizontal: 17,
    marginTop: -4,
    marginBottom: 6,
    fontFamily: fonts.medium,
    fontSize: 12.5,
    color: colors.textSoft,
  },
  content: { paddingHorizontal: 17, paddingTop: 8, paddingBottom: 24, gap: 12 },
  star: { color: colors.danger },

  section: {
    borderRadius: 14,
    backgroundColor: colors.surface,
    overflow: 'hidden',
    shadowColor: '#0B1F14',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
  sectionHead: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  sectionHeadOpen: { backgroundColor: SECTION_TINT },
  sectionTitle: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.text,
  },
  sectionBody: { paddingHorizontal: 14, paddingTop: 4, paddingBottom: 16 },

  label: {
    marginTop: 12,
    marginBottom: 7,
    fontFamily: fonts.semiBold,
    fontSize: 13,
    color: colors.text,
  },
  pair: { flexDirection: 'row', gap: 12 },
  numberBox: {
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 13,
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.text,
  },
  numberBoxLocked: { backgroundColor: '#F3F6F7', color: colors.textBody },
  bp: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  slash: { fontFamily: fonts.semiBold, fontSize: 16, color: colors.text },

  noteBox: {
    marginTop: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 13,
    paddingTop: 11,
    paddingBottom: 8,
  },
  note: {
    minHeight: 54,
    maxHeight: 140,
    padding: 0,
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 18,
    color: colors.text,
  },
  counter: {
    alignSelf: 'flex-end',
    marginTop: 4,
    fontFamily: fonts.semiBold,
    fontSize: 11,
    color: colors.text,
  },

  uploadWrap: { gap: 10, marginTop: 2 },
  upload: {
    height: 78,
    borderRadius: 10,
    borderWidth: 1.3,
    borderStyle: 'dashed',
    borderColor: UPLOAD_BORDER,
    backgroundColor: UPLOAD_BG,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  uploadText: { fontFamily: fonts.medium, fontSize: 13, color: colors.text },

  goals: { gap: 2 },
  goalRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  goal: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 7,
  },
  box: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1.4,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: colors.success, borderColor: colors.success },
  goalText: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 13.5,
    color: colors.text,
  },
  addGoal: {
    marginTop: 10,
    height: 46,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addGoalText: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.text },
  newGoal: {
    marginTop: 10,
    height: 46,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 16,
    paddingRight: 18,
    gap: 10,
  },
  newGoalInput: {
    flex: 1,
    height: '100%',
    fontFamily: fonts.medium,
    fontSize: 13.5,
    color: colors.text,
  },
  newGoalAdd: { fontFamily: fonts.bold, fontSize: 14, color: colors.primary },

  trends: { gap: 14 },
  trend: {},
  trendTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  trendIcon: { width: 28, paddingTop: 1, alignItems: 'center' },
  trendLabel: {
    marginBottom: 4,
    fontFamily: fonts.semiBold,
    fontSize: 13,
    color: colors.text,
  },
  trendRight: { width: 112, alignItems: 'flex-end' },
  trendValue: { fontFamily: fonts.bold, fontSize: 13, color: colors.text },
  trendHint: {
    marginTop: 4,
    fontFamily: fonts.medium,
    fontSize: 10.5,
    color: colors.textMuted,
  },
  badge: {
    marginTop: 4,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
    backgroundColor: colors.limeTint,
  },
  badgeUp: { backgroundColor: colors.warningTint },
  badgeFlat: { backgroundColor: '#EEF1F2' },
  badgeText: { fontFamily: fonts.bold, fontSize: 11, color: TREND },
  badgeTextUp: { color: colors.warning },
  badgeTextFlat: { color: colors.textSoft },

  footer: {
    paddingHorizontal: 17,
    paddingTop: 12,
    backgroundColor: colors.background,
  },
  footerRow: { flexDirection: 'row', gap: 12 },
  backBtn: {
    flex: 1,
    height: 56,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: { fontFamily: fonts.bold, fontSize: 16, color: colors.text },
});
