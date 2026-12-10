import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import {
  Appointment,
  DayAvailability,
  DayKey,
  DietitianNote,
  INITIAL_AVAILABILITY,
  INITIAL_PAYOUTS,
  initialAppointments,
  Payout,
  SharedFile,
} from '../data/practice';

type Ctx = {
  appointments: Appointment[];
  getAppointment: (id: string) => Appointment | undefined;
  accept: (id: string) => void;
  /** dietitian declines / cancels */
  decline: (id: string) => void;
  reschedule: (id: string, start: Date) => void;
  complete: (id: string, callSeconds?: number) => void;
  shareWithPatient: (id: string, files: SharedFile[], note: string) => void;
  saveNote: (id: string, note: DietitianNote) => void;

  payouts: Payout[];
  pendingAmount: number;
  requestWithdrawal: () => void;

  accepting: boolean; // "Availability Status" — accepting new bookings
  setAccepting: (on: boolean) => void;
  availability: Record<DayKey, DayAvailability>;
  setDay: (day: DayKey, value: DayAvailability) => void;
};

const PracticeContext = createContext<Ctx | null>(null);

// The dietitian's appointments, earnings and schedule.
// TODO: replace with API calls.
export function PracticeProvider({ children }: { children: React.ReactNode }) {
  const [appointments, setAppointments] = useState<Appointment[]>(initialAppointments);
  const [payouts, setPayouts] = useState<Payout[]>(INITIAL_PAYOUTS);
  const [accepting, setAccepting] = useState(true);
  const [availability, setAvailability] = useState(INITIAL_AVAILABILITY);

  const patch = useCallback(
    (id: string, p: Partial<Appointment>) =>
      setAppointments(prev => prev.map(a => (a.id === id ? { ...a, ...p } : a))),
    [],
  );

  const getAppointment = useCallback((id: string) => appointments.find(a => a.id === id), [appointments]);
  const accept = useCallback((id: string) => patch(id, { status: 'upcoming' }), [patch]);
  const decline = useCallback((id: string) => patch(id, { status: 'declined' }), [patch]);
  const reschedule = useCallback((id: string, start: Date) => patch(id, { start }), [patch]);
  const complete = useCallback(
    (id: string, callSeconds?: number) => patch(id, { status: 'completed', callSeconds }),
    [patch],
  );
  const shareWithPatient = useCallback(
    (id: string, files: SharedFile[], note: string) =>
      patch(id, { sharedFiles: files, sharedNote: note || undefined }),
    [patch],
  );

  const saveNote = useCallback((id: string, note: DietitianNote) => patch(id, { note }), [patch]);

  const pendingAmount = payouts.filter(p => p.status === 'pending').reduce((s, p) => s + p.amount, 0);
  const requestWithdrawal = useCallback(
    () => setPayouts(prev => prev.map(p => (p.status === 'pending' ? { ...p, status: 'requested' } : p))),
    [],
  );

  const setDay = useCallback(
    (day: DayKey, value: DayAvailability) => setAvailability(prev => ({ ...prev, [day]: value })),
    [],
  );

  const value = useMemo<Ctx>(
    () => ({
      appointments,
      getAppointment,
      accept,
      decline,
      reschedule,
      complete,
      shareWithPatient,
      saveNote,
      payouts,
      pendingAmount,
      requestWithdrawal,
      accepting,
      setAccepting,
      availability,
      setDay,
    }),
    [
      appointments,
      getAppointment,
      accept,
      decline,
      reschedule,
      complete,
      shareWithPatient,
      saveNote,
      payouts,
      pendingAmount,
      requestWithdrawal,
      accepting,
      availability,
      setDay,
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
