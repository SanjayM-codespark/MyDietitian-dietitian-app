import React, { useCallback } from 'react';
import { Platform, StatusBar, UIManager } from 'react-native';
import { createNavigationContainerRef, NavigationContainer } from '@react-navigation/native';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PracticeProvider } from './src/context/PracticeContext';
import { RegistrationProvider } from './src/context/RegistrationContext';
import { SessionProvider } from './src/context/SessionContext';
import { AlertHost } from './src/components/AppAlert';
import RootNavigator from './src/navigation/RootNavigator';
import { RootStackParamList } from './src/navigation/types';

const navigationRef = createNavigationContainerRef<RootStackParamList>();

if (Platform.OS === 'android') {
  UIManager.setLayoutAnimationEnabledExperimental?.(true);
}

function App() {
  // the API rejected the saved token (expired / logged out elsewhere)
  const onSignedOut = useCallback(() => {
    if (navigationRef.isReady()) {
      navigationRef.reset({ index: 0, routes: [{ name: 'Onboarding' }] });
    }
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <KeyboardProvider>
        <RegistrationProvider>
          <SessionProvider onSignedOut={onSignedOut}>
            <PracticeProvider>
              <NavigationContainer ref={navigationRef}>
                <RootNavigator />
              </NavigationContainer>
              <AlertHost />
            </PracticeProvider>
          </SessionProvider>
        </RegistrationProvider>
      </KeyboardProvider>
    </SafeAreaProvider>
  );
}

export default App;
