import React from 'react';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider } from './src/context/AppContext';
import RootNavigator from './src/navigation/RootNavigator';
import { colors } from './src/theme';

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <NavigationContainer
          theme={{
            ...DefaultTheme,
            fonts: {
              regular: { fontFamily: 'System', fontWeight: '400' },
              medium: { fontFamily: 'System', fontWeight: '500' },
              bold: { fontFamily: 'System', fontWeight: '600' },
              heavy: { fontFamily: 'System', fontWeight: '700' },
            },
            colors: {
              ...DefaultTheme.colors,
              primary: colors.red,
              background: colors.background,
              card: colors.white,
              text: colors.navy,
              border: colors.border,
              notification: colors.red,
            },
          }}
        >
          <StatusBar style="light" backgroundColor={colors.navyDeep} />
          <RootNavigator />
        </NavigationContainer>
      </AppProvider>
    </SafeAreaProvider>
  );
}
