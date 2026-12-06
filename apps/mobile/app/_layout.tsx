import React from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { MobileAuthProvider } from "../src/lib/auth-context";

export default function RootLayout() {
  return (
    <MobileAuthProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: "#000000" },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="direct/index" options={{ headerShown: true, title: "Messages", headerStyle: { backgroundColor: "#000" }, headerTintColor: "#fff" }} />
        <Stack.Screen name="notifications" options={{ headerShown: true, title: "Notifications", headerStyle: { backgroundColor: "#000" }, headerTintColor: "#fff" }} />
        <Stack.Screen name="login" options={{ presentation: "modal" }} />
      </Stack>
    </MobileAuthProvider>
  );
}
