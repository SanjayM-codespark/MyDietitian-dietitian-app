import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { toApiDay, toAppointment, toFile, toLocalIso, toPayout } from '../api/mappers';
import * as Api from '../api/dietitian';
import {
  Appointment,
  DayAvailability,
  DayKey,
  EMPTY_AVAILABILITY,
  Payout,
  SharedFile,
} from '../data/practice';
import { useApprovedUserId } from './SessionContext';

type Ctx = {
  appointments: Appointment[];
  loading: boolean;
  /** GET /appointments for all three tabs */
  refresh: () => Promise<void>;
  getAppointment: (id: string) => Appointment | undefined;
  /** GET /appointments/{id} — patient history, files and note */
  loadAppointment: (id: string) => Promise<Appointment>;
  /** keep the list in sync with an appointment another call returned */
  upsert: (a: Appointment) => Appointment;
  accept: (id: string) => Promise<void>;
  /** dietitian declines / cancels — the patient is refunded */
  decline: (id: string, reason?: string) => Promise<void>;
  reschedule: (id: string, start: Date) => Promise<void>;
  complete: (id: string, callSeconds?: number) => Promise<void>;
  /** uploads a picked file for this consultation and returns it with its server id */
  uploadFile: (id: string, category: 'meal_plan' | 'education' | 'document', file: SharedFile) => Promise<SharedFile>;
  removeFile: (id: string, fileId: string) => Promise<void>;
  /** uploads any new files, then shares them all with the patient */
  shareWithPatient: (id: string, files: SharedFile[], note: string) => Promise<void>;

  // earnings
  earnings: Api.ApiEarnings | null;
  payouts: Payout[];
  pendingAmount: number;
  refreshEarnings: () => Promise<void>;
  requestWithdrawal: () => Promise<string>;

  // availability
  accepting: boolean;
  setAccepting: (on: boolean) => Promise<void>;
  availability: Record<DayKey, DayAvailability>;
  setDay: (day: DayKey, value: DayAvailability) => Promise<void>;
  refreshAvailability: () => Promise<void>;
};

const PracticeContext = createContext<Ctx | null>(null);

const TABS = ['upcoming', 'completed', 'declined'] as const;

// The dietitian's appointments, earnings and schedule (approved accounts only).
export function PracticeProvider({ children }: { children: React.ReactNode }) {
  const userId = useApprovedUserId();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(false);
  const [earnings, setEarnings] = useState<Api.ApiEarnings | null>(null);
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [accepting, setAcceptingState] = useState(true);
  const [availability, setAvailability] = useState(EMPTY_AVAILABILITY);

  const upsert = useCallback((a: Appointment) => {
    setAppointments(prev =>
      prev.some(x => x.id === a.id)
        ? prev.map(x =>
            x.id === a.id
              ? // list items carry no files / note — keep the ones we already loaded
                { ...x, ...a, files: a.files ?? x.files, note: a.note ?? x.note, sharedFiles: a.sharedFiles ?? x.sharedFiles }
              : x,
          )
        : [a, ...prev],
    );
    return a;
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const lists = await Promise.all(TABS.map(tab => Api.listAppointments(tab)));
      const fresh = lists.flatMap(l => l.data.map(toAppointment));
      setAppointments(prev =>
        fresh.map(a => {
          const old = prev.find(x => x.id === a.id);
          return old ? { ...old, ...a, files: old.files, note: old.note, sharedFiles: old.sharedFiles } : a;
        }),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshEarnings = useCallback(async () => {
    const [summary, history] = await Promise.all([Api.getEarnings(), Api.getPayouts()]);
    setEarnings(summary);
    setPayouts(history.data.map(toPayout));
  }, []);

  const applyAvailability = useCallback((a: Api.ApiAvailability) => {
    setAcceptingState(a.accepting_bookings);
    setAvailability({ ...EMPTY_AVAILABILITY, ...a.days });
  }, []);

  const refreshAvailability = useCallback(async () => {
    applyAvailability((await Api.getAvailability()).availability);
  }, [applyAvailability]);

  useEffect(() => {
    if (userId) {
      refresh().catch(() => {});
      refreshEarnings().catch(() => {});
      refreshAvailability().catch(() => {});
    } else {
      setAppointments([]);
      setEarnings(null);
      setPayouts([]);
      setAvailability(EMPTY_AVAILABILITY);
    }
  }, [userId, refresh, refreshEarnings, refreshAvailability]);

  const getAppointment = useCallback((id: string) => appointments.find(a => a.id === id), [appointments]);

  const loadAppointment = useCallback(
    async (id: string) => upsert(toAppointment((await Api.getAppointment(id)).appointment)),
    [upsert],
  );

  const accept = useCallback(async (id: string) => {
    upsert(toAppointment((await Api.acceptAppointment(id)).appointment));
  }, [upsert]);

  const decline = useCallback(async (id: string, reason?: string) => {
    upsert(toAppointment((await Api.declineAppointment(id, reason)).appointment));
  }, [upsert]);

  const reschedule = useCallback(async (id: string, start: Date) => {
    upsert(toAppointment((await Api.rescheduleAppointment(id, toLocalIso(start))).appointment));
  }, [upsert]);

  const complete = useCallback(async (id: string, callSeconds?: number) => {
    upsert(toAppointment((await Api.completeAppointment(id, callSeconds)).appointment));
  }, [upsert]);

  const uploadFile = useCallback(
    async (id: string, category: 'meal_plan' | 'education' | 'document', file: SharedFile) => {
      const { file: saved } = await Api.uploadAppointmentFile(id, category, {
        uri: file.uri,
        name: file.name,
        type: file.type ?? 'application/octet-stream',
      });
      // the upload response has no download link; keep the local copy for viewing
      return { ...toFile(saved), uri: saved.download_url ?? file.uri };
    },
    [],
  );

  const removeFile = useCallback(async (id: string, fileId: string) => {
    await Api.deleteAppointmentFile(id, fileId);
  }, []);

  const shareWithPatient = useCallback(
    async (id: string, files: SharedFile[], note: string) => {
      const uploaded = await Promise.all(files.map(f => (f.id ? f : uploadFile(id, 'document', f))));
      const res = await Api.shareWithPatient(id, uploaded.map(f => f.id!), note.trim());
      upsert(toAppointment(res.appointment));
    },
    [uploadFile, upsert],
  );

  const requestWithdrawal = useCallback(async () => {
    const res = await Api.requestWithdrawal();
    refreshEarnings().catch(() => {});
    return res.message;
  }, [refreshEarnings]);

  const setAccepting = useCallback(async (on: boolean) => {
    setAcceptingState(on);
    try {
      applyAvailability((await Api.setAccepting(on)).availability);
    } catch (e) {
      setAcceptingState(!on);
      throw e;
    }
  }, [applyAvailability]);

  const setDay = useCallback(async (day: DayKey, value: DayAvailability) => {
    applyAvailability((await Api.setDay(day, toApiDay(value))).availability);
  }, [applyAvailability]);

  const pendingAmount = earnings?.pending_amount ?? 0;

  const value = useMemo<Ctx>(
    () => ({
      appointments,
      loading,
      refresh,
      getAppointment,
      loadAppointment,
      upsert,
      accept,
      decline,
      reschedule,
      complete,
      uploadFile,
      removeFile,
      shareWithPatient,
      earnings,
      payouts,
      pendingAmount,
      refreshEarnings,
      requestWithdrawal,
      accepting,
      setAccepting,
      availability,
      setDay,
      refreshAvailability,
    }),
    [
      appointments,
      loading,
      refresh,
      getAppointment,
      loadAppointment,
      upsert,
      accept,
      decline,
      reschedule,
      complete,
      uploadFile,
      removeFile,
      shareWithPatient,
      earnings,
      payouts,
      pendingAmount,
      refreshEarnings,
      requestWithdrawal,
      accepting,
      setAccepting,
      availability,
      setDay,
      refreshAvailability,
    ],
  );

  return <PracticeContext.Provider value={value}>{children}</PracticeContext.Provider>;
}

export function usePractice() {
  const ctx = useContext(PracticeContext);
  if (!ctx) {
    throw new Error('usePractice must be used inside PracticeProvider');
  }
  return ctx;
}
