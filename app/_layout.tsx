import '@/constants/i18nConfig';
import React from 'react';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { darkTheme } from '@/constants/theme';
import { FinanceProvider, useFinance } from '@/context/FinanceContext';

function RootNavigator() {
  const { isDark, theme, hydrated } = useFinance();

  if (!hydrated) {
    return (
      <View style={{ flex: 1, backgroundColor: darkTheme.bg }}>
        <StatusBar style="light" />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.bg },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="notifications" />
        <Stack.Screen
          name="add-transaction"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <FinanceProvider>
          <RootNavigator />
        </FinanceProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}