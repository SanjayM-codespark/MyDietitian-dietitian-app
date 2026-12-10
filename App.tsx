import React from 'react';
import { Platform, StatusBar, UIManager } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PracticeProvider } from './src/context/PracticeContext';
import { RegistrationProvider } from './src/context/RegistrationContext';
import { AlertHost } from './src/components/AppAlert';
import RootNavigator from './src/navigation/RootNavigator';

if (Platform.OS === 'android') {
  UIManager.setLayoutAnimationEnabledExperimental?.(true);
}

function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <KeyboardProvider>
        <RegistrationProvider>
          <PracticeProvider>
            <NavigationContainer>
              <RootNavigator />
            </NavigationContainer>
            <AlertHost />
          </PracticeProvider>
        </RegistrationProvider>
      </KeyboardProvider>
    </SafeAreaProvider>
  );
}

export default App;
