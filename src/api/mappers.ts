import {
  Appointment,
  DayAvailability,
  DayKey,
  DietitianNote,
  EMPTY_NOTE,
  Goal,
  Patient,
  PatientHistory,
  Payout,
  PERSON_PLACEHOLDER,
  SharedFile,
} from '../data/practice';
import {
  ApiAppointment,
  ApiAvailability,
  ApiDay,
  ApiFile,
  ApiHistory,
  ApiNote,
  ApiPatient,
  ApiPayout,
  NoteBody,
} from './dietitian';

/** API image URL → <Image> source, with a placeholder when there is none. */
export const imageFrom = (url: string | null | undefined) => (url ? { uri: url } : PERSON_PLACEHOLDER);

export const toFile = (f: ApiFile): SharedFile => ({
  id: f.id,
  uri: f.download_url ?? '',
  name: f.name,
  size: f.size,
  type: f.type,
  category: f.category,
  shared: f.shared,
});

export const toPatient = (p: ApiPatient): Patient => ({
  id: p.id,
  name: p.name,
  gender: p.gender === 'male' ? 'Male' : p.gender === 'female' ? 'Female' : null,
  age: p.age,
  avatar: imageFrom(p.avatar_url),
  conditions: p.conditions ?? [],
  otherCondition: p.other_condition ?? undefined,
  goals: p.goals ?? [],
  foodPreferences: p.food_preferences ?? [],
  heightCm: p.height_cm ?? undefined,
  weightKg: p.weight_kg ?? undefined,
  city: p.city ?? undefined,
  pastVisits: p.past_visits?.map(v => ({
    id: v.id,
    code: v.code,
    date: new Date(v.date),
    area: v.area ?? undefined,
    weight: v.weight ?? undefined,
    diagnosis: v.diagnosis ?? undefined,
    noteStatus: v.note_status,
  })),
});

const num = (n: number | null | undefined) => (n == null ? '' : String(n));
const text = (s: string | null | undefined) => s ?? '';

/** API note → the note form (numbers kept as typed strings). */
export function toNote(n: ApiNote | null | undefined, template?: Goal[]): DietitianNote {
  if (!n) {
    return { ...EMPTY_NOTE, goals: template?.length ? template : EMPTY_NOTE.goals };
  }
  return {
    weight: num(n.weight),
    height: num(n.height),
    waist: num(n.waist),
    anthropometricAnalysis: text(n.anthropometric_analysis),
    cholesterol: num(n.cholesterol),
    glucose: num(n.glucose),
    bpSystolic: num(n.bp_systolic),
    bpDiastolic: num(n.bp_diastolic),
    biochemicalAnalysis: text(n.biochemical_analysis),
    foodIntake: text(n.food_intake),
    physicalFindings: text(n.physical_findings),
    diagnosis: text(n.diagnosis),
    prescription: text(n.prescription),
    dietaryPlan: text(n.dietary_plan),
    mealPlanFiles: (n.meal_plan_files ?? []).map(toFile),
    education: text(n.education),
    educationFiles: (n.education_files ?? []).map(toFile),
    goals: (n.goals?.length ? n.goals : template ?? EMPTY_NOTE.goals).map((g, i) => ({
      id: g.id ?? `c${i}`,
      text: g.text,
      done: g.done,
    })),
    nextAppointment: text(n.next_appointment),
    submittedAt: n.submitted_at ? new Date(n.submitted_at) : undefined,
  };
}

const toNumber = (s: string) => {
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : null;
};

/** The note form → PUT / POST note body (files are uploaded separately). */
export const noteBody = (n: DietitianNote): NoteBody => ({
  weight: toNumber(n.weight),
  height: toNumber(n.height),
  waist: toNumber(n.waist),
  anthropometric_analysis: n.anthropometricAnalysis.trim(),
  cholesterol: toNumber(n.cholesterol),
  glucose: toNumber(n.glucose),
  bp_systolic: toNumber(n.bpSystolic),
  bp_diastolic: toNumber(n.bpDiastolic),
  biochemical_analysis: n.biochemicalAnalysis.trim(),
  food_intake: n.foodIntake.trim(),
  physical_findings: n.physicalFindings.trim(),
  diagnosis: n.diagnosis.trim(),
  prescription: n.prescription.trim(),
  dietary_plan: n.dietaryPlan.trim(),
  education: n.education.trim(),
  // custom goals added in the app have no server id yet
  goals: n.goals.map(g => (g.id.startsWith('new-') ? { text: g.text, done: g.done } : g)),
  next_appointment: n.nextAppointment || undefined,
});

/** API history → trend lines keyed like the app's metrics. */
export const toHistory = (h: ApiHistory | undefined): PatientHistory => ({
  weight: h?.metrics.weight ?? [],
  waist: h?.metrics.waist ?? [],
  cholesterol: h?.metrics.cholesterol ?? [],
  glucose: h?.metrics.glucose ?? [],
  bpSystolic: h?.metrics.bp_systolic ?? [],
  bpDiastolic: h?.metrics.bp_diastolic ?? [],
});

export function toAppointment(a: ApiAppointment): Appointment {
  return {
    id: a.id,
    code: a.code,
    patientId: a.patient_id,
    patient: toPatient(a.patient),
    type: a.type,
    mode: a.mode === 'in-person' ? 'in-person' : 'video',
    start: new Date(a.start),
    durationMins: a.duration_mins,
    fee: Number(a.fee),
    earning: Number(a.earning),
    area: a.area ?? '',
    notes: a.notes ?? undefined,
    status: a.status,
    previousStart: a.previous_start ? new Date(a.previous_start) : undefined,
    callSeconds: a.call_seconds ?? undefined,
    noteStatus: a.note_status,
    files: a.files?.map(toFile),
    sharedFiles: a.shared_files?.map(toFile),
    sharedNote: a.shared_note ?? undefined,
    note: a.note ? toNote(a.note) : undefined,
    cancelReason: a.cancel_reason ?? undefined,
    canAccept: a.can_accept,
    canDecline: a.can_decline,
    canReschedule: a.can_reschedule,
    canStart: a.can_start,
  };
}

export const toPayout = (p: ApiPayout): Payout => ({
  id: p.id,
  bookingCode: p.booking_code,
  patientName: p.patient_name,
  amount: Number(p.amount),
  consultationDate: new Date(p.consultation_date),
  status: p.status,
  reference: p.payout_reference ?? undefined,
});

export const toAvailability = (a: ApiAvailability): Record<DayKey, DayAvailability> => a.days;

export const toApiDay = (d: DayAvailability): ApiDay => ({
  enabled: d.enabled,
  hours: { start: d.hours.start, end: d.hours.end },
  breaks: d.breaks.map(b => ({ start: b.start, end: b.end })),
});

/** Date → ISO with the device's offset, e.g. 2026-12-15T10:15:00+08:00 (what reschedule expects). */
export function toLocalIso(d: Date) {
  const pad = (n: number) => String(Math.abs(n)).padStart(2, '0');
  const off = -d.getTimezoneOffset();
  const sign = off >= 0 ? '+' : '-';
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00` +
    `${sign}${pad(Math.floor(Math.abs(off) / 60))}:${pad(Math.abs(off) % 60)}`
  );
}
