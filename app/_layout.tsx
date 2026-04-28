import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        {/* This tells the app that 'index' is the main starting point */}
        <Stack.Screen name="index" />
      </Stack>
      <StatusBar style="light" />
    </>
  );
}