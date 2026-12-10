import { ImageSourcePropType } from 'react-native';

// Mock practice data from the Figma — replace with the API.
// Photos are placeholders borrowed from the patient app; swap for real ones.

export type Patient = {
  id: string;
  name: string;
  gender: 'Male' | 'Female';
  age: number;
  avatar: ImageSourcePropType;
};

export type Mode = 'video' | 'in-person';
/** pending = new request waiting for the dietitian; upcoming = accepted */
export type AppointmentStatus =
  | 'pending'
  | 'upcoming'
  | 'completed'
  | 'declined';

export type SharedFile = {
  uri: string;
  name: string;
  size: number;
  type: string | null;
};

export type Appointment = {
  id: string;
  patientId: string;
  type: 'Initial Consultation' | 'Follow-Up';
  mode: Mode;
  start: Date;
  durationMins: number;
  fee: number; // RM
  area: string;
  notes?: string;
  status: AppointmentStatus;
  /** set when the consultation ends */
  callSeconds?: number;
  sharedFiles?: SharedFile[];
  sharedNote?: string;
  /** the dietitian's clinical note, written after the session */
  note?: DietitianNote;
};

export type Goal = { id: string; text: string; done: boolean };

/** The ADIME-style note from the Figma ("Dietitian Note", 3 steps). Numbers are kept as typed. */
export type DietitianNote = {
  // 1. Anthropometric
  weight: string; // kg
  height: string; // cm
  waist: string; // cm
  anthropometricAnalysis: string;
  // 2. Biochemical
  cholesterol: string; // mg/dL
  glucose: string; // mg/dL
  bpSystolic: string; // mmHg
  bpDiastolic: string;
  biochemicalAnalysis: string;
  // 3–5
  foodIntake: string;
  physicalFindings: string;
  diagnosis: string;
  // 6. Intervention
  prescription: string;
  dietaryPlan: string;
  mealPlanFiles: SharedFile[];
  education: string;
  educationFiles: SharedFile[];
  // 7. Monitoring & Evaluation
  goals: Goal[];
  nextAppointment: string;
  /** unset while it is still a draft */
  submittedAt?: Date;
};

export const EMPTY_NOTE: DietitianNote = {
  weight: '',
  height: '',
  waist: '',
  anthropometricAnalysis: '',
  cholesterol: '',
  glucose: '',
  bpSystolic: '',
  bpDiastolic: '',
  biochemicalAnalysis: '',
  foodIntake: '',
  physicalFindings: '',
  diagnosis: '',
  prescription: '',
  dietaryPlan: '',
  mealPlanFiles: [],
  education: '',
  educationFiles: [],
  goals: [
    { id: 'g1', text: 'Maintain 5,000+ steps daily', done: false },
    { id: 'g2', text: 'Include 2 servings of vegetables daily', done: false },
    { id: 'g3', text: 'Reduce added sugar intake', done: false },
    { id: 'g4', text: 'Drink 2–3 litres of water daily', done: false },
  ],
  nextAppointment: '',
};

export const FOLLOW_UP_OPTIONS = [
  '1 Week',
  '2 Weeks',
  '4 Weeks',
  '6 Weeks',
  '8 Weeks',
  '3 Months',
  'No follow-up needed',
];

/** BMI from the typed weight (kg) and height (cm); '' until both are valid */
export function bmiOf(weight: string, height: string) {
  const w = parseFloat(weight);
  const h = parseFloat(height) / 100;
  return w > 0 && h > 0 ? (w / (h * h)).toFixed(1) : '';
}

export type MetricKey =
  | 'weight'
  | 'waist'
  | 'cholesterol'
  | 'glucose'
  | 'bpSystolic'
  | 'bpDiastolic';

/** Earlier readings per patient, oldest first, for the Monitoring trend lines. */
export const PATIENT_HISTORY: Record<
  string,
  Partial<Record<MetricKey, number[]>>
> = {
  p1: {
    weight: [92.4, 91.0],
    waist: [104, 102],
    cholesterol: [232, 221],
    glucose: [168, 142],
    bpSystolic: [142, 136],
    bpDiastolic: [92, 88],
  },
  p2: {
    weight: [73.1, 71.3],
    waist: [78, 75],
    cholesterol: [212, 200],
    glucose: [118, 110],
    bpSystolic: [128, 124],
    bpDiastolic: [82, 80],
  },
  p3: {
    weight: [81.0, 80.2],
    waist: [96, 95],
    cholesterol: [198, 190],
    glucose: [104, 101],
    bpSystolic: [146, 140],
    bpDiastolic: [94, 90],
  },
  p4: {
    weight: [68.0, 66.4],
    waist: [82, 80],
    cholesterol: [186, 180],
    glucose: [96, 94],
    bpSystolic: [118, 116],
    bpDiastolic: [76, 76],
  },
};

export type Payout = {
  id: string;
  amount: number;
  consultationDate: Date;
  status: 'pending' | 'requested' | 'paid';
};

export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

/** minutes since midnight */
export type Range = { start: number; end: number };

export type DayAvailability = {
  enabled: boolean;
  hours: Range;
  breaks: Range[];
};

export const DAYS: { key: DayKey; label: string }[] = [
  { key: 'mon', label: 'Monday' },
  { key: 'tue', label: 'Tuesday' },
  { key: 'wed', label: 'Wednesday' },
  { key: 'thu', label: 'Thursday' },
  { key: 'fri', label: 'Friday' },
  { key: 'sat', label: 'Saturday' },
  { key: 'sun', label: 'Sunday' },
];

export const PATIENTS: Patient[] = [
  {
    id: 'p1',
    name: 'Amir',
    gender: 'Male',
    age: 34,
    avatar: require('../assets/images/people/amir.png'),
  },
  {
    id: 'p2',
    name: 'Nur Aisyah',
    gender: 'Female',
    age: 28,
    avatar: require('../assets/images/people/nur_aisyah.png'),
  },
  {
    id: 'p3',
    name: 'Lim Jun Hao',
    gender: 'Male',
    age: 41,
    avatar: require('../assets/images/people/lim_jun_hao.png'),
  },
  {
    id: 'p4',
    name: 'Lee Xin Yi',
    gender: 'Female',
    age: 31,
    avatar: require('../assets/images/people/lee_xin_yi.png'),
  },
];

export const getPatient = (id: string) => PATIENTS.find(p => p.id === id)!;

/** the signed-in dietitian (until the API provides the profile) */
export const ME = {
  name: 'Nur Farhana',
  role: 'Renal Dietitian',
  avatar:
    require('../assets/images/people/nur_farhana.png') as ImageSourcePropType,
};

const at = (dayOffset: number, h: number, m = 0) => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + dayOffset, h, m);
};

// Dates are relative to today so "Today" / "Tomorrow" read correctly.
export function initialAppointments(): Appointment[] {
  return [
    {
      id: 'a1',
      patientId: 'p1',
      type: 'Initial Consultation',
      mode: 'video',
      start: at(1, 10),
      durationMins: 30,
      fee: 150,
      area: 'Diabetes Nutrition',
      notes: 'Newly diagnosed with type 2 diabetes; wants help planning meals.',
      status: 'pending',
    },
    {
      id: 'a2',
      patientId: 'p2',
      type: 'Initial Consultation',
      mode: 'video',
      start: at(0, 11, 30),
      durationMins: 30,
      fee: 180,
      area: 'Body Weight Management',
      notes: 'Review progress, update diet plan and discuss next goals.',
      status: 'upcoming',
    },
    {
      id: 'a3',
      patientId: 'p3',
      type: 'Follow-Up',
      mode: 'in-person',
      start: at(0, 14),
      durationMins: 30,
      fee: 150,
      area: 'Renal Nutrition',
      notes: 'Check latest kidney function results and adjust protein intake.',
      status: 'pending',
    },
    {
      id: 'a4',
      patientId: 'p4',
      type: 'Follow-Up',
      mode: 'video',
      start: at(1, 11),
      durationMins: 30,
      fee: 150,
      area: 'Weight Management',
      status: 'pending',
    },
    {
      id: 'a5',
      patientId: 'p3',
      type: 'Follow-Up',
      mode: 'in-person',
      start: at(-2, 14),
      durationMins: 30,
      fee: 150,
      area: 'Renal Nutrition',
      status: 'completed',
      callSeconds: 27 * 60 + 10,
    },
    {
      id: 'a6',
      patientId: 'p4',
      type: 'Follow-Up',
      mode: 'video',
      start: at(-1, 11),
      durationMins: 30,
      fee: 150,
      area: 'Weight Management',
      status: 'declined',
    },
  ];
}

export const INITIAL_PAYOUTS: Payout[] = [
  {
    id: 'po1',
    amount: 120,
    consultationDate: new Date(2026, 9, 25),
    status: 'pending',
  },
  {
    id: 'po2',
    amount: 130,
    consultationDate: new Date(2026, 9, 27),
    status: 'pending',
  },
];

const NINE_TO_FIVE: Range = { start: 9 * 60, end: 17 * 60 };
const LUNCH: Range = { start: 13 * 60, end: 14 * 60 };

export const INITIAL_AVAILABILITY: Record<DayKey, DayAvailability> = {
  mon: {
    enabled: true,
    hours: NINE_TO_FIVE,
    breaks: [LUNCH, { start: 15 * 60 + 30, end: 16 * 60 }],
  },
  tue: { enabled: true, hours: NINE_TO_FIVE, breaks: [LUNCH] },
  wed: { enabled: true, hours: { start: 9 * 60, end: 13 * 60 }, breaks: [] },
  thu: { enabled: true, hours: NINE_TO_FIVE, breaks: [LUNCH] },
  fri: { enabled: true, hours: NINE_TO_FIVE, breaks: [LUNCH] },
  sat: { enabled: false, hours: NINE_TO_FIVE, breaks: [] },
  sun: { enabled: false, hours: NINE_TO_FIVE, breaks: [] },
};

// ---------- formatting ----------

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
const pad = (n: number) => String(n).padStart(2, '0');

/** 570 → "09:30 AM" */
export function formatMinutes(mins: number) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${pad(h % 12 || 12)}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`;
}

/** "10:00 AM" */
export const formatTime = (d: Date) =>
  formatMinutes(d.getHours() * 60 + d.getMinutes());

/** "Wed, 14 Jan 2026" */
export const formatDate = (d: Date) =>
  `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${
    MONTHS[d.getMonth()]
  } ${d.getFullYear()}`;

/** "25 Oct 2026" */
export const formatShortDate = (d: Date) =>
  `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;

const dayDiff = (d: Date) => {
  const now = new Date();
  const a = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const b = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).getTime();
  return Math.round((a - b) / 86400000);
};

export const isToday = (d: Date) => dayDiff(d) === 0;

/** "Today, 10:00 AM" / "Tomorrow, 11:00 AM" / "Thu, 15 Jan, 9:00 AM" */
export function formatWhen(d: Date) {
  const diff = dayDiff(d);
  const day =
    diff === 0
      ? 'Today'
      : diff === 1
      ? 'Tomorrow'
      : diff === -1
      ? 'Yesterday'
      : `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
  return `${day}, ${formatTime(d)}`;
}

export const endOf = (a: Appointment) =>
  new Date(a.start.getTime() + a.durationMins * 60000);

/** "10:00 AM - 10:30 AM" */
export const formatRange = (a: Appointment) =>
  `${formatTime(a.start)} - ${formatTime(endOf(a))}`;

/** 1785 → "29:45" */
export const formatDuration = (secs: number) =>
  `${pad(Math.floor(secs / 60))}:${pad(secs % 60)}`;

/** 2840 → "RM 2,840.00" */
export const formatRM = (n: number, decimals = 2) =>
  `RM ${n.toLocaleString('en-MY', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;

export const MODE_LABEL: Record<Mode, string> = {
  video: 'Video Consultation',
  'in-person': 'In-Person Consultation',
};
export const MODE_CHIP: Record<Mode, string> = {
  video: 'Video Consulting',
  'in-person': 'In-Person Consulting',
};
