import { ImageSourcePropType } from 'react-native';

// Practice data types (filled from the dietitian API — see src/api/mappers.ts).

/** Placeholder photo for patients without one. */
export const PERSON_PLACEHOLDER = require('../assets/images/people/placeholder.png') as ImageSourcePropType;

export type PastVisit = {
  id: string;
  code: string;
  date: Date;
  area?: string;
  weight?: number;
  diagnosis?: string;
  noteStatus: string;
};

export type Patient = {
  id: string;
  name: string;
  gender: 'Male' | 'Female' | null;
  age: number | null;
  avatar: ImageSourcePropType;
  conditions: string[];
  otherCondition?: string;
  goals: string[];
  foodPreferences: string[];
  heightCm?: number;
  weightKg?: number;
  city?: string;
  pastVisits?: PastVisit[];
};

export type Mode = 'video' | 'in-person';
/** pending = new request waiting for the dietitian; upcoming = accepted */
export type AppointmentStatus =
  | 'pending'
  | 'upcoming'
  | 'completed'
  | 'declined';

/** A file on the device (just picked, no id yet) or on the server (id + download link as uri). */
export type SharedFile = {
  /** server id — set once uploaded */
  id?: string;
  uri: string;
  name: string;
  size: number;
  type: string | null;
  category?: 'meal_plan' | 'education' | 'document';
  /** already shared with the patient */
  shared?: boolean;
};

export type Appointment = {
  id: string;
  /** shown to the user, e.g. "BK923628" */
  code: string;
  patientId: string;
  patient: Patient;
  type: 'Initial Consultation' | 'Follow-Up';
  mode: Mode;
  start: Date;
  durationMins: number;
  fee: number; // RM
  area: string;
  notes?: string;
  status: AppointmentStatus;
  /** rescheduled: the original slot */
  previousStart?: Date;
  /** RM the dietitian receives */
  earning: number;
  /** set when the consultation ends */
  callSeconds?: number;
  noteStatus: 'none' | 'draft' | 'submitted';
  /** every file uploaded for this consultation (details only) */
  files?: SharedFile[];
  sharedFiles?: SharedFile[];
  sharedNote?: string;
  /** the dietitian's clinical note, written after the session (details only) */
  note?: DietitianNote;
  cancelReason?: string;
  canAccept: boolean;
  canDecline: boolean;
  canReschedule: boolean;
  canStart: boolean;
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

/** Earlier readings per metric, oldest first, for the Monitoring trend lines (from GET note → history). */
export type PatientHistory = Partial<Record<MetricKey, number[]>>;

export type Payout = {
  id: string;
  bookingCode: string;
  patientName: string;
  amount: number;
  consultationDate: Date;
  status: 'pending' | 'requested' | 'paid';
  reference?: string;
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

const NINE_TO_FIVE: Range = { start: 9 * 60, end: 17 * 60 };

/** shown until GET /availability answers */
export const EMPTY_AVAILABILITY: Record<DayKey, DayAvailability> = {
  mon: { enabled: false, hours: NINE_TO_FIVE, breaks: [] },
  tue: { enabled: false, hours: NINE_TO_FIVE, breaks: [] },
  wed: { enabled: false, hours: NINE_TO_FIVE, breaks: [] },
  thu: { enabled: false, hours: NINE_TO_FIVE, breaks: [] },
  fri: { enabled: false, hours: NINE_TO_FIVE, breaks: [] },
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
