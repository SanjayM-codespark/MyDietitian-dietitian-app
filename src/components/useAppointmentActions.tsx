import React, { useState } from 'react';
import { NavigationProp, useNavigation } from '@react-navigation/native';
import { usePractice } from '../context/PracticeContext';
import { Appointment, formatWhen, getPatient } from '../data/practice';
import { RootStackParamList } from '../navigation/types';
import RescheduleSheet from './RescheduleSheet';
import { appAlert } from './AppAlert';

/**
 * Accept / cancel / reschedule / join, shared by Home, Appointments and
 * Consultation Details. Render `sheet` once in the screen.
 */
export function useAppointmentActions() {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const { accept, decline, reschedule } = usePractice();
  const [rescheduling, setRescheduling] = useState<Appointment | null>(null);

  const cancel = (a: Appointment) => {
    const name = getPatient(a.patientId).name;
    appAlert(
      a.status === 'pending' ? 'Decline request?' : 'Cancel consultation?',
      `${name} will be notified and refunded.`,
      [
        { text: 'Keep', style: 'cancel' },
        { text: a.status === 'pending' ? 'Decline' : 'Cancel Consultation', style: 'destructive', onPress: () => decline(a.id) },
      ],
    );
  };

  const join = (a: Appointment) =>
    a.mode === 'video'
      ? navigation.navigate('VideoCall', { appointmentId: a.id })
      : navigation.navigate('ConsultationDetails', { appointmentId: a.id });

  const open = (a: Appointment) => navigation.navigate('ConsultationDetails', { appointmentId: a.id });

  const sheet = (
    <RescheduleSheet
      appointment={rescheduling}
      onClose={() => setRescheduling(null)}
      onConfirm={start => {
        if (rescheduling) {
          reschedule(rescheduling.id, start);
          appAlert(
            'Consultation rescheduled',
            `${getPatient(rescheduling.patientId).name} has been notified of the new time: ${formatWhen(start)}.`,
            undefined,
            { tone: 'success', icon: 'calendar' },
          );
        }
        setRescheduling(null);
      }}
    />
  );

  return { accept: (a: Appointment) => accept(a.id), cancel, reschedule: setRescheduling, join, open, sheet };
}
