import { api, request } from './client';

/*
 * Every endpoint in "MyDietitian — Dietitian App API" (Postman collection),
 * with the response shapes from its saved examples.
 */

// ---------- shapes ----------

export type NextStep = 'documents' | 'profile' | 'pending' | 'rejected' | 'dashboard';

export type ApiVerification = {
  status: 'incomplete' | 'pending' | 'approved' | 'rejected';
  rejection_reason: string | null;
  submitted_at: string | null;
  verified_at: string | null;
};

export type ApiDocument = {
  id: string;
  key: 'certificate' | 'identity';
  name: string;
  size: number;
  type: string;
  status: string;
  uploaded_at: string;
  download_path: string;
  download_url?: string;
};

export type ApiProfile = {
  full_name: string;
  title: string | null;
  expertise: string[];
  experience: string;
  years_experience: number;
  languages: string[];
  fee: number | null;
  fees: { video: number | null; chat: number | null; in_person: number | null };
  gender: 'male' | 'female' | null;
  moh_license_no: string | null;
  bio: string | null;
  education: string | null;
  clinic: string | null;
  city: string | null;
  state: string | null;
  accepting_bookings: boolean;
  rating: number;
  reviews: number;
};

export type ApiUser = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  avatar_url: string | null;
  verification: ApiVerification;
  next_step: NextStep;
  profile: ApiProfile;
  documents: { certificate: ApiDocument | null; identity: ApiDocument | null };
  bank: { bank_name: string; account_name: string; account_last4: string } | null;
};

export type ApiPastVisit = {
  id: string;
  code: string;
  date: string;
  area: string | null;
  mode: string;
  note_status: string;
  weight: number | null;
  diagnosis: string | null;
};

export type ApiPatient = {
  id: string;
  name: string;
  gender: 'male' | 'female' | null;
  age: number | null;
  avatar_url: string | null;
  conditions: string[];
  other_condition: string | null;
  goals: string[];
  food_preferences: string[];
  height_cm: number | null;
  weight_kg: number | null;
  city: string | null;
  past_visits_count?: number;
  past_visits?: ApiPastVisit[];
};

export type ApiFile = {
  id: string;
  name: string;
  size: number;
  type: string;
  category: 'meal_plan' | 'education' | 'document';
  shared: boolean;
  uploaded_at: string;
  download_path: string;
  download_url?: string;
};

export type ApiGoal = { id?: string; text: string; done: boolean };

export type ApiNote = {
  weight: number | null;
  height: number | null;
  bmi: number | null;
  waist: number | null;
  anthropometric_analysis: string | null;
  cholesterol: number | null;
  glucose: number | null;
  bp_systolic: number | null;
  bp_diastolic: number | null;
  biochemical_analysis: string | null;
  food_intake: string | null;
  physical_findings: string | null;
  diagnosis: string | null;
  prescription: string | null;
  dietary_plan: string | null;
  meal_plan_files: ApiFile[];
  education: string | null;
  education_files: ApiFile[];
  goals: ApiGoal[];
  next_appointment: string | null;
  submitted_at: string | null;
  updated_at: string | null;
};

export type ApiAppointment = {
  id: string;
  code: string;
  patient_id: string;
  patient: ApiPatient;
  type: 'Initial Consultation' | 'Follow-Up';
  mode: 'video' | 'in-person';
  consultation_type: string;
  start: string;
  end: string;
  previous_start: string | null;
  duration_mins: number;
  fee: number;
  earning: number;
  payment: string;
  area: string | null;
  notes: string | null;
  status: 'pending' | 'upcoming' | 'completed' | 'declined';
  tab: 'upcoming' | 'completed' | 'declined';
  accepted_at: string | null;
  call_seconds: number | null;
  note_status: 'none' | 'draft' | 'submitted';
  shared_at: string | null;
  can_accept: boolean;
  can_decline: boolean;
  can_reschedule: boolean;
  can_start: boolean;
  // details only
  files?: ApiFile[];
  shared_files?: ApiFile[];
  shared_note?: string | null;
  note?: ApiNote | null;
  cancel_reason?: string | null;
  cancelled_by?: string | null;
};

export type ApiHome = {
  user: { name: string; role: string | null; avatar_url: string | null };
  verification: ApiVerification;
  accepting_bookings: boolean;
  unread_notifications: number;
  pending_requests: number;
  stats: { todays_bookings: number; active_patients: number; month_earnings: number; diet_plans_shared: number };
  next_request: ApiAppointment | null;
  today: ApiAppointment[];
  banners: { id: number; title: string; subtitle: string; cta_label: string; cta_link: string; image_url: string | null }[];
};

export type ApiHistory = {
  metrics: Record<'weight' | 'waist' | 'cholesterol' | 'glucose' | 'bp_systolic' | 'bp_diastolic', number[]>;
  visits: ({ date: string } & Record<string, number | string | null>)[];
  patient_progress: { week: number; logged_at: string; weight: number; waist: number; body_fat: number }[];
};

export type ApiNoteResponse = {
  note: ApiNote | null;
  template: { goals: ApiGoal[] };
  follow_up_options: string[];
  history: ApiHistory;
};

export type NoteBody = Partial<{
  weight: number | null;
  height: number | null;
  waist: number | null;
  anthropometric_analysis: string;
  cholesterol: number | null;
  glucose: number | null;
  bp_systolic: number | null;
  bp_diastolic: number | null;
  biochemical_analysis: string;
  food_intake: string;
  physical_findings: string;
  diagnosis: string;
  prescription: string;
  dietary_plan: string;
  education: string;
  goals: ApiGoal[];
  next_appointment: string;
}>;

export type ApiPayout = {
  id: string;
  booking_code: string;
  patient_name: string;
  amount: number;
  consultation_date: string;
  status: 'pending' | 'requested' | 'paid';
  payout_reference: string | null;
};

export type ApiEarnings = {
  pending_amount: number;
  requested_amount: number;
  paid_amount: number;
  this_month: number;
  total_earned: number;
  consultations_this_month: number;
  bank: ApiUser['bank'];
  min_withdrawal: number;
  recent: ApiPayout[];
};

export type ApiWithdrawal = {
  id: string;
  reference: string;
  amount: number;
  consultations: number;
  status: 'requested' | 'released' | string;
  note: string | null;
  bank_name: string;
  account_last4: string;
  requested_at: string;
  released_at: string | null;
};

export type ApiDay = { enabled: boolean; hours: { start: number; end: number }; breaks: { start: number; end: number }[] };
export type ApiDayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
export type ApiAvailability = {
  accepting_bookings: boolean;
  configured: boolean;
  timezone: string;
  session_minutes: number;
  days: Record<ApiDayKey, ApiDay>;
};

export type ApiNotification = {
  id: string;
  kind: string;
  title: string;
  body: string;
  at: string;
  read: boolean;
  booking_id: string | null;
};

export type ApiOptions = {
  expertise: string[];
  experience: string[];
  languages: string[];
  genders: string[];
  follow_up_options: string[];
  default_goals: string[];
  file_categories: string[];
  decline_reasons: string[];
  min_withdrawal: number;
  session_minutes: number;
  max_upload_mb: number;
  currency: string;
};

export type ProfileBody = Partial<{
  full_name: string;
  expertise: string[];
  experience: string;
  languages: string[];
  fee: number;
  fee_in_person: number;
  title: string;
  gender: 'male' | 'female';
  moh_license_no: string;
  bio: string;
  education: string;
  clinic: string;
  city: string;
  state: string;
  email: string;
}>;

type Paged<T> = { data: T[]; meta?: { current_page: number; last_page: number; total: number } };

export type UploadFile = { uri: string; name: string; type: string };

const form = (fields: Record<string, string>, file?: UploadFile, fileKey = 'file') => {
  const f = new FormData();
  Object.entries(fields).forEach(([k, v]) => f.append(k, v));
  if (file) {
    f.append(fileKey, file as unknown as Blob);
  }
  return f;
};

// ---------- 1. Auth ----------

export type SendOtpResponse = { message: string; contact: string; is_new_user: boolean; expires_in: number; debug_otp?: string };

export const sendOtp = (contact: string) => api.post<SendOtpResponse>('/auth/send-otp', { contact });
export const resendOtp = (contact: string) => api.post<SendOtpResponse>('/auth/resend-otp', { contact });
export const verifyOtp = (contact: string, otp: string, deviceName: string) =>
  api.post<{ token: string; token_type: string; next_step: NextStep; user: ApiUser }>('/auth/verify-otp', {
    contact,
    otp,
    device_name: deviceName,
  });
export const logout = () => api.post<{ ok: boolean }>('/auth/logout');

// ---------- 2. Registration & profile ----------

export const getOptions = () => api.get<ApiOptions>('/options');
export const getMe = () => api.get<{ user: ApiUser }>('/me');
export const getVerification = () =>
  api.get<{ verification: ApiVerification; next_step: NextStep }>('/me/verification');
export const uploadDocument = (type: 'certificate' | 'identity', file: UploadFile) =>
  api.upload<{ user: ApiUser }>('/me/documents', form({ type }, file));
export const deleteDocument = (type: 'certificate' | 'identity') =>
  api.delete<{ user: ApiUser }>(`/me/documents/${type}`);
export const updateProfile = (body: ProfileBody) => api.put<{ user: ApiUser }>('/me', body);
export const submitRegistration = () => api.post<{ user: ApiUser }>('/me/submit');
export const uploadAvatar = (file: UploadFile) => api.upload<{ user: ApiUser }>('/me/avatar', form({}, file, 'avatar'));
export const setBank = (body: { bank_name: string; account_name: string; account_number: string }) =>
  api.put<{ user: ApiUser }>('/me/bank', body);

// ---------- 3. Home ----------

export const getHome = () => api.get<ApiHome>('/home');

// ---------- 4. Appointments ----------

export const listAppointments = (tab: 'upcoming' | 'completed' | 'declined') =>
  api.get<Paged<ApiAppointment>>('/appointments', { tab });
export const getAppointment = (id: string) => api.get<{ appointment: ApiAppointment }>(`/appointments/${id}`);
export const acceptAppointment = (id: string) =>
  api.post<{ appointment: ApiAppointment }>(`/appointments/${id}/accept`);
export const declineAppointment = (id: string, reason?: string) =>
  api.post<{ appointment: ApiAppointment }>(`/appointments/${id}/decline`, reason ? { reason } : {});
/** start: ISO with offset, e.g. 2026-12-15T10:15:00+08:00 */
export const rescheduleAppointment = (id: string, start: string) =>
  api.post<{ appointment: ApiAppointment }>(`/appointments/${id}/reschedule`, { start });
export const completeAppointment = (id: string, callSeconds?: number) =>
  api.post<{ appointment: ApiAppointment }>(`/appointments/${id}/complete`, callSeconds ? { call_seconds: callSeconds } : {});
// ---------- video call (Zoom) ----------
// see backend docs/VIDEO_CALL_API.md

export type MeetingStatus = 'too_early' | 'waiting' | 'live' | 'ended' | 'expired' | 'unavailable';

export type ApiMeeting = {
  status: MeetingStatus;
  can_join: boolean;
  opens_at: string | null;
  closes_at: string | null;
  started_at: string | null;
  ended_at: string | null;
  patient_joined_at: string | null;
  patient_left_at: string | null;
  call_seconds: number | null;
  server_time: string;
};

/** Short-lived Zoom credentials: fetch right before opening the call; never store or log them. */
export type ApiZoomCredentials = {
  sdk_jwt: string;
  meeting_number: string;
  password: string;
  user_name: string;
  /** 1 = host (dietitian), 0 = attendee (patient) */
  role: 0 | 1;
  expires_at: string;
  /** dietitian only: host token, keep in memory only */
  zak?: string;
  /** patient only: opens the call in the Zoom app / a browser */
  join_url?: string;
};

export const getMeeting = (id: string) => api.get<{ meeting: ApiMeeting }>(`/appointments/${id}/meeting`);
/** creates + starts the Zoom call, or rejoins it */
export const startMeeting = (id: string) =>
  api.post<{ meeting: ApiMeeting; zoom: ApiZoomCredentials }>(`/appointments/${id}/meeting/start`);
/** ends the call for everyone and completes the consultation (safe to call twice) */
export const endMeeting = (id: string, callSeconds?: number) =>
  api.post<{ appointment: ApiAppointment }>(`/appointments/${id}/meeting/end`, callSeconds ? { call_seconds: callSeconds } : {});

export const uploadAppointmentFile = (id: string, category: ApiFile['category'], file: UploadFile) =>
  api.upload<{ file: ApiFile }>(`/appointments/${id}/files`, form({ category }, file));
export const deleteAppointmentFile = (id: string, fileId: string) =>
  api.delete<{ ok: boolean }>(`/appointments/${id}/files/${fileId}`);
export const shareWithPatient = (id: string, fileIds: string[], note?: string) =>
  api.post<{ appointment: ApiAppointment }>(`/appointments/${id}/share`, { file_ids: fileIds, note: note || undefined });

// ---------- 5. Dietitian note ----------

export const getNote = (id: string) => api.get<ApiNoteResponse>(`/appointments/${id}/note`);
export const saveNoteDraft = (id: string, body: NoteBody) =>
  api.put<ApiNoteResponse>(`/appointments/${id}/note`, body);
export const submitNote = (id: string, body: NoteBody) =>
  api.post<ApiNoteResponse>(`/appointments/${id}/note/submit`, body);

// ---------- 6. Earnings ----------

export const getEarnings = () => api.get<ApiEarnings>('/earnings');
export const getPayouts = (page = 1) => api.get<Paged<ApiPayout>>('/earnings/payouts', { page });
export const getWithdrawals = () => api.get<Paged<ApiWithdrawal>>('/earnings/withdrawals');
export const requestWithdrawal = () =>
  api.post<{ message: string; withdrawal: { id: string; reference: string; amount: number; status: string } }>(
    '/earnings/withdraw',
  );

// ---------- 7. Availability ----------

export const getAvailability = () => api.get<{ availability: ApiAvailability }>('/availability');
export const setAccepting = (accepting: boolean) =>
  api.put<{ availability: ApiAvailability }>('/availability/status', { accepting_bookings: accepting });
export const setDay = (day: ApiDayKey, value: ApiDay) =>
  api.put<{ availability: ApiAvailability }>(`/availability/days/${day}`, value);
export const setWeek = (body: { accepting_bookings?: boolean; days: Partial<Record<ApiDayKey, ApiDay>> }) =>
  api.put<{ availability: ApiAvailability }>('/availability', body);

// ---------- 8. Notifications ----------

export const listNotifications = () => api.get<{ unread_count: number; data: ApiNotification[] }>('/notifications');
export const markNotificationRead = (id: string) =>
  api.post<{ notification: ApiNotification }>(`/notifications/${id}/read`);
export const markAllNotificationsRead = () => api.post<{ ok: boolean; unread_count: number }>('/notifications/read-all');
export const registerDevice = (token: string, platform: 'android' | 'ios', deviceName: string) =>
  api.post<{ push_enabled: boolean }>('/devices', { token, platform, device_name: deviceName });
export const removeDevice = (token: string) => request<{ ok: boolean }>('DELETE', '/devices', { body: { token } });

// ---------- 9. Help & support ----------

export const listTickets = () => api.get<Paged<{ id: string; code: string; subject: string; category: string; status: string; created_at: string; updated_at: string }> & { support_email: string | null }>('/support/tickets');
export const getPage = (slug: string) =>
  api.get<{ page: { slug: string; title: string; body: string; version: string; updated_at: string } }>(`/pages/${slug}`);
export type ApiTicket = { id: string; code: string; subject: string; category: string; status: string; created_at: string; updated_at: string };
export type ApiTicketMessage = { body: string; from_support: boolean; author: string; at: string };
export const createTicket = (body: { subject: string; category: string; message: string }) =>
  api.post<{ ticket: ApiTicket }>('/support/tickets', body);
export const getTicket = (id: string) =>
  api.get<{ ticket: ApiTicket; messages: ApiTicketMessage[] }>(`/support/tickets/${id}`);
export const replyTicket = (id: string, message: string) =>
  api.post<{ ticket: ApiTicket; messages: ApiTicketMessage[] }>(`/support/tickets/${id}/reply`, { message });
