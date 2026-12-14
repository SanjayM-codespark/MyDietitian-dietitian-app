import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import Icon from '../components/Icon';
import PrimaryButton from '../components/PrimaryButton';
import { appAlert } from '../components/AppAlert';
import { usePractice } from '../context/PracticeContext';
import * as Api from '../api/dietitian';
import type { ApiMeeting } from '../api/dietitian';
import { errorMessage, isApiError } from '../api/client';
import { toAppointment } from '../api/mappers';
import ZoomCall, { ZoomLaunch, zoomAvailable } from '../call/ZoomCall';
import { formatRange, formatTime, MODE_LABEL } from '../data/practice';
import { ScreenProps } from '../navigation/types';
import { colors, fonts } from '../theme';

/*
 * Video consultation (Zoom). The dietitian is the host:
 *   Start Call  -> POST meeting/start -> Zoom startMeeting (Zoom's own call UI opens on top)
 *   hang up     -> back here: Rejoin (meeting/start again) or End Consultation
 *   End         -> POST meeting/end (ends it for everyone, completes the consultation) -> Dietitian Note
 * Backend contract: docs/VIDEO_CALL_API.md.
 */

const POLL_MS = 10000;

type Phase = 'idle' | 'opening' | 'in_call' | 'ending';

const pad = (n: number) => String(n).padStart(2, '0');
const clock = (s: number) => `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;

export default function VideoCallScreen({ navigation, route }: ScreenProps<'VideoCall'>) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const id = route.params.appointmentId;
  const { getAppointment, loadAppointment, upsert } = usePractice();
  const a = getAppointment(id);

  const [meeting, setMeeting] = useState<ApiMeeting | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  /** server clock minus device clock, so "opens at" and the call timer agree with the server */
  const [offset, setOffset] = useState(0);
  const [phase, setPhase] = useState<Phase>('idle');
  const [sdkJwt, setSdkJwt] = useState<string | null>(null);
  const [launch, setLaunch] = useState<ZoomLaunch | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const applyMeeting = useCallback((m: ApiMeeting) => {
    setMeeting(m);
    setOffset(new Date(m.server_time).getTime() - Date.now());
    setLoadError(null);
  }, []);

  const refresh = useCallback(async () => {
    try {
      applyMeeting((await Api.getMeeting(id)).meeting);
    } catch (e) {
      setLoadError(errorMessage(e));
    }
  }, [id, applyMeeting]);

  // opened without the appointment in memory (e.g. from a notification)
  const hasAppointment = !!a;
  useEffect(() => {
    if (!hasAppointment) {
      loadAppointment(id).catch(() => {});
    }
  }, [id, hasAppointment, loadAppointment]);

  // call status now, then every 10 s while this lobby is showing
  useEffect(() => {
    if (phase !== 'idle') {
      return;
    }
    refresh();
    const t = setInterval(refresh, POLL_MS);
    return () => clearInterval(t);
  }, [phase, refresh]);

  // ticks the call timer
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const start = async () => {
    if (phase !== 'idle') {
      return;
    }
    if (!zoomAvailable()) {
      appAlert(
        'Video calls unavailable',
        'This version of the app cannot open video calls. Please install the latest update.',
        undefined,
        { tone: 'warning' },
      );
      return;
    }
    setPhase('opening');
    try {
      const res = await Api.startMeeting(id);
      applyMeeting(res.meeting);
      setSdkJwt(j => j ?? res.zoom.sdk_jwt);
      setLaunch(l => ({ creds: res.zoom, attempt: (l?.attempt ?? 0) + 1 }));
    } catch (e) {
      setPhase('idle');
      const roomsBusy = isApiError(e) && e.code === 'no_host_available';
      appAlert(roomsBusy ? 'All video rooms are busy' : 'Could not start the call', errorMessage(e), undefined, {
        tone: 'warning',
      });
    }
  };

  // POST meeting/end: closes the call for the patient too and completes the consultation
  const end = async () => {
    if (phase === 'ending') {
      return;
    }
    setPhase('ending');
    try {
      const res = await Api.endMeeting(id);
      upsert(toAppointment(res.appointment));
      navigation.replace('DietitianNote', { appointmentId: id });
    } catch (e) {
      setPhase('idle');
      appAlert('Could not end the consultation', errorMessage(e), undefined, { tone: 'warning' });
    }
  };

  // alert buttons fire later: always call the latest start / end
  const startRef = useRef(start);
  startRef.current = start;
  const endRef = useRef(end);
  endRef.current = end;

  const confirmEnd = () =>
    appAlert(
      'End consultation?',
      'This ends the call for the patient too and marks the consultation as completed.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'End consultation', style: 'destructive', onPress: () => endRef.current() },
      ],
      { tone: 'danger', icon: 'phoneDown' },
    );

  const onInCall = useCallback(() => setPhase('in_call'), []);

  // Zoom's call UI closed. A hang-up and a dropped connection look the same, so ask.
  const onClosed = useCallback(() => {
    setPhase('idle');
    appAlert(
      'You left the call',
      'Has the consultation finished? If your connection dropped, rejoin. The patient can stay in the call meanwhile.',
      [
        { text: 'Rejoin call', style: 'cancel', onPress: () => startRef.current() },
        { text: 'End consultation', style: 'destructive', onPress: () => endRef.current() },
      ],
      { tone: 'info', icon: 'video' },
    );
  }, []);

  const onError = useCallback((message: string) => {
    // drop the SDK session; the next attempt initializes it with fresh credentials
    setSdkJwt(null);
    setLaunch(null);
    setPhase('idle');
    appAlert('Video call', message, undefined, { tone: 'warning' });
  }, []);

  const patient = a?.patient;
  const status = meeting?.status;
  const started = !!meeting?.started_at && status === 'live';
  const elapsed = meeting?.started_at
    ? Math.max(0, Math.floor((now + offset - new Date(meeting.started_at).getTime()) / 1000))
    : 0;

  let line: string;
  if (phase === 'opening') {
    line = 'Opening the call…';
  } else if (phase === 'in_call') {
    line = `Call in progress · ${clock(elapsed)}`;
  } else if (phase === 'ending') {
    line = 'Ending the consultation…';
  } else if (!meeting) {
    line = loadError ?? 'Checking the call…';
  } else if (status === 'too_early') {
    line = meeting.opens_at
      ? `You can start the call from ${formatTime(new Date(meeting.opens_at))}`
      : 'It is too early to start this call';
  } else if (status === 'waiting') {
    line = `Ready when you are. ${patient?.name ?? 'The patient'} is notified when you start.`;
  } else if (status === 'live') {
    line =
      meeting.patient_joined_at && !meeting.patient_left_at
        ? `Call in progress · ${clock(elapsed)} · patient in the call`
        : `Call in progress · ${clock(elapsed)}`;
  } else if (status === 'ended') {
    line = 'This consultation has ended.';
  } else if (status === 'expired') {
    line = 'The time for this call has passed.';
  } else {
    line = 'This consultation cannot be held as a video call.';
  }

  const busy = phase !== 'idle';
  const canStart = !!meeting?.can_join && phase === 'idle';
  const spinning = phase === 'opening' || phase === 'ending' || (!meeting && !loadError);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />

      {/* the patient's photo as the backdrop */}
      {patient && <Image source={patient.avatar} style={[styles.backdrop, { width, height }]} resizeMode="cover" />}
      <Svg width={width} height={height * 0.6} style={styles.shade} pointerEvents="none">
        <Defs>
          <LinearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#000" stopOpacity={0} />
            <Stop offset="1" stopColor="#000" stopOpacity={0.8} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={width} height={height * 0.6} fill="url(#shade)" />
      </Svg>

      {!busy && (
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={10}
          style={[styles.close, { top: insets.top + 12 }]}
          accessibilityRole="button"
          accessibilityLabel="Close"
        >
          <Icon name="close" size={22} strokeWidth={2.2} color={colors.white} />
        </Pressable>
      )}

      <View style={[styles.bottom, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
        <Text style={styles.name} numberOfLines={1}>
          {patient?.name ?? 'Consultation'}
        </Text>
        {a && (
          <Text style={styles.meta} numberOfLines={1}>
            {a.type} · {MODE_LABEL[a.mode]} · {formatRange(a)}
          </Text>
        )}

        <View style={styles.statusRow}>
          {spinning && <ActivityIndicator size="small" color={colors.white} />}
          {(phase === 'in_call' || (phase === 'idle' && started)) && <View style={styles.liveDot} />}
          <Text style={styles.status}>{line}</Text>
        </View>

        <View style={styles.actions}>
          {status === 'ended' && phase === 'idle' ? (
            <PrimaryButton
              title={a?.note?.submittedAt ? 'View Note' : 'Write Note'}
              variant="lime"
              onPress={() => navigation.replace('DietitianNote', { appointmentId: id })}
            />
          ) : (
            <PrimaryButton
              title={started ? 'Rejoin Call' : 'Start Call'}
              variant="lime"
              onPress={start}
              disabled={!canStart}
              loading={phase === 'opening'}
            />
          )}

          {started && phase === 'idle' && (
            <Pressable
              onPress={confirmEnd}
              style={({ pressed }) => [styles.endBtn, pressed && styles.pressed]}
              accessibilityRole="button"
            >
              <Icon name="phoneDown" size={20} strokeWidth={2} color={colors.white} />
              <Text style={styles.endText}>End Consultation</Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* the Zoom SDK; renders nothing itself */}
      {sdkJwt && (
        <ZoomCall sdkJwt={sdkJwt} launch={launch} onInCall={onInCall} onClosed={onClosed} onError={onError} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.primaryDeep },
  backdrop: { position: 'absolute', left: 0, top: 0, opacity: 0.85 },
  shade: { position: 'absolute', left: 0, bottom: 0 },
  close: {
    position: 'absolute',
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20 },
  name: { fontFamily: fonts.bold, fontSize: 24, color: colors.white, textAlign: 'center' },
  meta: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
    marginTop: 6,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 14,
    minHeight: 22,
  },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.danger },
  status: { fontFamily: fonts.semiBold, fontSize: 15, color: colors.white, textAlign: 'center', flexShrink: 1 },
  actions: { marginTop: 22, gap: 12 },
  endBtn: {
    height: 54,
    borderRadius: 27,
    backgroundColor: colors.danger,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  endText: { fontFamily: fonts.semiBold, fontSize: 16, color: colors.white },
  pressed: { opacity: 0.85 },
});
