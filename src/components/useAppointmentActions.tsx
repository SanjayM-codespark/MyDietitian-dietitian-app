import React, { useState } from 'react';
import { NavigationProp, useNavigation } from '@react-navigation/native';
import { errorMessage } from '../api/client';
import { usePractice } from '../context/PracticeContext';
import { Appointment, formatWhen } from '../data/practice';
import { RootStackParamList } from '../navigation/types';
import DeclineSheet from './DeclineSheet';
import RescheduleSheet from './RescheduleSheet';
import { appAlert } from './AppAlert';

const failed = (title: string) => (e: unknown) =>
  appAlert(title, errorMessage(e), undefined, { tone: 'warning' });

/**
 * Accept / cancel / reschedule / join, shared by Home, Appointments and
 * Consultation Details. Render `sheet` once in the screen.
 */
export function useAppointmentActions() {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const { accept, decline, reschedule } = usePractice();
  const [rescheduling, setRescheduling] = useState<Appointment | null>(null);
  const [declining, setDeclining] = useState<Appointment | null>(null);

  const acceptRequest = (a: Appointment) =>
    accept(a.id)
      .then(() =>
        appAlert(
          'Consultation accepted',
          `${a.patient.name} has been notified.`,
          undefined,
          {
            tone: 'success',
            icon: 'calendar',
          },
        ),
      )
      .catch(failed('Could not accept'));

  // opens the reason sheet; POST decline with the chosen reason
  const cancel = (a: Appointment) => setDeclining(a);

  const join = (a: Appointment) =>
    a.mode === 'video'
      ? navigation.navigate('VideoCall', { appointmentId: a.id })
      : navigation.navigate('ConsultationDetails', { appointmentId: a.id });

  const open = (a: Appointment) =>
    navigation.navigate('ConsultationDetails', { appointmentId: a.id });

  const sheet = (
    <>
      <DeclineSheet
        appointment={declining}
        onClose={() => setDeclining(null)}
        onConfirm={reason => {
          const a = declining;
          setDeclining(null);
          if (!a) {
            return;
          }
          decline(a.id, reason)
            .then(() =>
              appAlert(
                a.status === 'pending'
                  ? 'Request declined'
                  : 'Consultation cancelled',
                `${a.patient.name} has been notified and refunded.`,
                undefined,
                { tone: 'success' },
              ),
            )
            .catch(
              failed(
                a.status === 'pending'
                  ? 'Could not decline'
                  : 'Could not cancel',
              ),
            );
        }}
      />
      <RescheduleSheet
        appointment={rescheduling}
        onClose={() => setRescheduling(null)}
        onConfirm={start => {
          const a = rescheduling;
          setRescheduling(null);
          if (!a) {
            return;
          }
          reschedule(a.id, start)
            .then(() =>
              appAlert(
                'Consultation rescheduled',
                `${
                  a.patient.name
                } has been notified of the new time: ${formatWhen(start)}.`,
                undefined,
                { tone: 'success', icon: 'calendar' },
              ),
            )
            .catch(failed('Could not reschedule'));
        }}
      />
    </>
  );

  return {
    accept: acceptRequest,
    cancel,
    reschedule: setRescheduling,
    join,
    open,
    sheet,
  };
}
