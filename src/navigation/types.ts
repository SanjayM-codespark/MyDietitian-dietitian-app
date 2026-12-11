import type { NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { DayKey } from '../data/practice';

export type MainTabParamList = {
  Home: undefined;
  /** tab: which list to open on */
  Appointments: { tab?: 'upcoming' | 'completed' | 'declined' } | undefined;
  Earnings: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  Splash: undefined;
  Onboarding: undefined;
  CreateAccount: undefined;
  /** debugOtp: returned by send-OTP on test servers — prefilled in dev builds */
  VerifyOtp: { contact: string; debugOtp?: string };
  IdentityVerification: undefined;
  /** edit: opened from Profile ("Edit Profile") instead of during sign-up */
  ProfessionalProfile: { mode?: 'edit' } | undefined;
  VerificationPending: undefined;
  Main: NavigatorScreenParams<MainTabParamList> | undefined;
  ConsultationDetails: { appointmentId: string };
  VideoCall: { appointmentId: string };
  DietitianNote: { appointmentId: string };
  ConsultationCompleted: { appointmentId: string };
  PayoutHistory: undefined;
  Availability: undefined;
  DayAvailability: { day: DayKey };
  BankDetails: undefined;
  Withdrawals: undefined;
  Notifications: undefined;
  // Help & Support
  Support: undefined;
  NewTicket: undefined;
  /** CMS page — privacy-policy, terms-and-conditions */
  Page: { slug: string; title: string };
  /** created: just submitted — shows a "ticket sent" note */
  Ticket: { ticketId: string; created?: boolean };
};

export type ScreenProps<T extends keyof RootStackParamList> =
  NativeStackScreenProps<RootStackParamList, T>;
