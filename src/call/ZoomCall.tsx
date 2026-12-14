import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NativeModules, PermissionsAndroid, Platform } from 'react-native';
import { ZoomSDKProvider, useZoom, useZoomEvents } from '@zoom/meetingsdk-react-native';

/*
 * Bridge to the Zoom Meeting SDK (@zoom/meetingsdk-react-native).
 *
 * Zoom draws its own full-screen call UI on top of the app; this component
 * renders nothing. The screen that mounts it keeps the "lobby" (status,
 * Start / Join / Rejoin / End buttons) and reacts to the callbacks below.
 *
 * Credentials come from the backend (meeting/start or meeting/join) right
 * before the call opens. They are only kept in memory, never stored or logged.
 *
 * The same file is used by the patient and the dietitian app.
 */

/** Subset of the backend's `zoom` object that the SDK needs. */
export type ZoomCredentials = {
  sdk_jwt: string;
  meeting_number: string;
  password: string;
  user_name: string;
  /** 1 = host (starts with `zak`), 0 = attendee (joins with `password`) */
  role: 0 | 1;
  zak?: string;
};

/** One attempt to open the call. Bump `attempt` to open it again (rejoin). */
export type ZoomLaunch = { creds: ZoomCredentials; attempt: number };

type Props = {
  /** Authorizes the SDK. Keep it stable for the screen's lifetime: a new value re-initializes Zoom. */
  sdkJwt: string;
  launch: ZoomLaunch | null;
  /** the user is in the call (Zoom's UI is showing) */
  onInCall: () => void;
  /** Zoom's call UI went away: the user hung up, the host ended it, or the connection dropped */
  onClosed: () => void;
  /** the call could not be opened, or Zoom reported an error */
  onError: (message: string) => void;
};

/** False until the app has been rebuilt with the native Zoom SDK linked in. */
export const zoomAvailable = () => !!NativeModules.RNZoomSDK;

const AUTH_OK = ['MobileRTCAuthError_Success', 'ZOOM_ERROR_SUCCESS'];
const MEET_OK = ['MobileRTCMeetError_Success', 'MEETING_ERROR_SUCCESS'];
/** wait this long for SDK authorization before giving up */
const AUTH_TIMEOUT_MS = 20000;

/** iOS reports 'MobileRTCMeetingState_InMeeting', Android 'InMeeting'. */
const stateName = (s: string) => s.replace(/^MobileRTCMeetingState_/, '');

function meetErrorText(error: string) {
  if (/Password/i.test(error)) {
    return 'The call details have expired. Please try again.';
  }
  if (/MeetingOver/i.test(error)) {
    return 'This call has already ended.';
  }
  if (/NotStart/i.test(error)) {
    return 'The call has not started yet.';
  }
  if (/Network|Connection|Timeout/i.test(error)) {
    return 'Could not connect to the call. Check your internet connection and try again.';
  }
  return 'The call could not be connected. Please try again.';
}

/** Zoom asks for these itself too; asking first gives our own wording a chance and avoids a silent no-video join. */
async function askAndroidPermissions() {
  if (Platform.OS !== 'android') {
    return;
  }
  try {
    await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.CAMERA,
      PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
    ]);
  } catch {
    // Zoom still joins; the user can allow camera / mic from its own UI
  }
}

export default function ZoomCall({ sdkJwt, ...rest }: Props) {
  // the provider initializes the SDK once per mount with this config
  const config = useMemo(() => ({ jwtToken: sdkJwt, domain: 'zoom.us', enableLog: __DEV__ }), [sdkJwt]);

  return (
    <ZoomSDKProvider key={sdkJwt} config={config}>
      <Runner {...rest} />
    </ZoomSDKProvider>
  );
}

function Runner({ launch, onInCall, onClosed, onError }: Omit<Props, 'sdkJwt'>) {
  // useZoom() returns a new object on every provider render; its methods are stable,
  // so read them through a ref instead of re-running effects (cleanup!) on each render
  const zoom = useZoom();
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const [authed, setAuthed] = useState(false);
  const cb = useRef({ onInCall, onClosed, onError });
  cb.current = { onInCall, onClosed, onError };

  // per attempt: has Zoom started connecting / did we already report the outcome?
  const opened = useRef(false);
  const reported = useRef(false);
  const launched = useRef<number | null>(null);

  const fail = (message: string) => {
    if (!reported.current) {
      reported.current = true;
      opened.current = false;
      cb.current.onError(message);
    }
  };
  const failRef = useRef(fail);
  failRef.current = fail;

  // Child effects run before the provider's, so these listeners are in place before initSDK fires.
  useZoomEvents({
    onAuthReturn: ({ error }) => {
      if (AUTH_OK.includes(error)) {
        setAuthed(true);
      } else {
        failRef.current('Video calls could not be set up right now. Please try again.');
      }
    },
    onAuthIdentityExpired: () => failRef.current('The call session has expired. Please close this screen and open the call again.'),
    onMeetingError: ({ error }) => {
      if (!MEET_OK.includes(error)) {
        failRef.current(meetErrorText(error));
      }
    },
    onMeetingStateChange: ({ state }) => {
      const s = stateName(state);
      if (s === 'Connecting' || s === 'WaitingForHost' || s === 'InWaitingRoom') {
        opened.current = true;
      } else if (s === 'InMeeting') {
        opened.current = true;
        cb.current.onInCall();
      } else if (s === 'Failed') {
        failRef.current('The call could not be connected. Please try again.');
      } else if ((s === 'Idle' || s === 'Ended') && opened.current) {
        opened.current = false;
        if (!reported.current) {
          reported.current = true;
          cb.current.onClosed();
        }
      }
    },
  });

  // fallback in case the auth event fired before we listened
  useEffect(() => {
    if (authed) {
      return;
    }
    let cancelled = false;
    const startedAt = Date.now();
    const id = setInterval(() => {
      zoomRef.current
        .isInitialized()
        .then(ok => {
          if (cancelled) {
            return;
          }
          if (ok) {
            setAuthed(true);
          } else if (Date.now() - startedAt > AUTH_TIMEOUT_MS) {
            clearInterval(id);
            failRef.current('Video calls could not be set up right now. Please try again.');
          }
        })
        .catch(() => {});
    }, 1000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [authed]);

  // open the call once per attempt, as soon as the SDK is authorized
  useEffect(() => {
    if (!launch || !authed || launched.current === launch.attempt) {
      return;
    }
    launched.current = launch.attempt;
    opened.current = false;
    reported.current = false;
    const c = launch.creds;

    (async () => {
      await askAndroidPermissions();
      const hide = { noInvite: true, noPhoneDialIn: true, noPhoneDialOut: true };
      const result =
        c.role === 1 && c.zak
          ? await zoomRef.current.startMeeting({ ...hide, userName: c.user_name, meetingNumber: c.meeting_number, zoomAccessToken: c.zak })
          : await zoomRef.current.joinMeeting({ ...hide, userName: c.user_name, meetingNumber: c.meeting_number, password: c.password });
      if (!MEET_OK.includes(result)) {
        failRef.current(meetErrorText(result));
      }
    })().catch(() => failRef.current('The call could not be connected. Please try again.'));
  }, [launch, authed]);

  // release the SDK when the call screen closes; the next call initializes it again
  useEffect(() => {
    const sdk = zoomRef;
    return () => sdk.current.cleanup();
  }, []);

  return null;
}
