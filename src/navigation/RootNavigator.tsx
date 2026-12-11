import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { colors } from '../theme';
import { RootStackParamList } from './types';
import SplashScreen from '../screens/SplashScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import CreateAccountScreen from '../screens/CreateAccountScreen';
import VerifyOtpScreen from '../screens/VerifyOtpScreen';
import IdentityVerificationScreen from '../screens/IdentityVerificationScreen';
import ProfessionalProfileScreen from '../screens/ProfessionalProfileScreen';
import VerificationPendingScreen from '../screens/VerificationPendingScreen';
import MainTabs from './MainTabs';
import DietitianNoteScreen from '../screens/DietitianNoteScreen';
import ConsultationDetailsScreen from '../screens/ConsultationDetailsScreen';
import VideoCallScreen from '../screens/VideoCallScreen';
import ConsultationCompletedScreen from '../screens/ConsultationCompletedScreen';
import PayoutHistoryScreen from '../screens/PayoutHistoryScreen';
import AvailabilityScreen from '../screens/AvailabilityScreen';
import DayAvailabilityScreen from '../screens/DayAvailabilityScreen';
import BankDetailsScreen from '../screens/BankDetailsScreen';
import WithdrawalsScreen from '../screens/WithdrawalsScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import SupportScreen from '../screens/SupportScreen';
import NewTicketScreen from '../screens/NewTicketScreen';
import TicketScreen from '../screens/TicketScreen';
import PageScreen from '../screens/PageScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="Splash"
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="Splash" component={SplashScreen} options={{ animation: 'none' }} />
      <Stack.Screen name="Onboarding" component={OnboardingScreen} options={{ animation: 'fade' }} />
      <Stack.Screen name="CreateAccount" component={CreateAccountScreen} />
      <Stack.Screen name="VerifyOtp" component={VerifyOtpScreen} />
      <Stack.Screen name="IdentityVerification" component={IdentityVerificationScreen} />
      <Stack.Screen name="ProfessionalProfile" component={ProfessionalProfileScreen} />
      <Stack.Screen
        name="VerificationPending"
        component={VerificationPendingScreen}
        options={{ animation: 'fade', gestureEnabled: false }}
      />
      <Stack.Screen name="Main" component={MainTabs} options={{ animation: 'fade', gestureEnabled: false }} />
      <Stack.Screen name="ConsultationDetails" component={ConsultationDetailsScreen} />
      <Stack.Screen name="VideoCall" component={VideoCallScreen} options={{ animation: 'fade', gestureEnabled: false }} />
      <Stack.Screen name="DietitianNote" component={DietitianNoteScreen} options={{ gestureEnabled: false }} />
      <Stack.Screen
        name="ConsultationCompleted"
        component={ConsultationCompletedScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen name="PayoutHistory" component={PayoutHistoryScreen} />
      <Stack.Screen name="Availability" component={AvailabilityScreen} />
      <Stack.Screen name="DayAvailability" component={DayAvailabilityScreen} />
      <Stack.Screen name="BankDetails" component={BankDetailsScreen} />
      <Stack.Screen name="Withdrawals" component={WithdrawalsScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="Support" component={SupportScreen} />
      <Stack.Screen name="NewTicket" component={NewTicketScreen} />
      <Stack.Screen name="Ticket" component={TicketScreen} />
      <Stack.Screen name="Page" component={PageScreen} />
    </Stack.Navigator>
  );
}
