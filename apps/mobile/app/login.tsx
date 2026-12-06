import React, { useState } from "react";
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useRouter } from "expo-router";
import { apiRequest } from "../src/lib/api";
import { useMobileAuth } from "../src/lib/auth-context";

export default function MobileLoginScreen() {
  const router = useRouter();
  const { saveToken } = useMobileAuth();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [needs2FA, setNeeds2FA] = useState(false);

  const handleLogin = async () => {
    try {
      const res = await apiRequest<{
        accessToken?: string;
        requiresTwoFactor?: boolean;
      }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          identifier,
          password,
          ...(needs2FA && totpCode ? { totpCode } : {}),
        }),
      });
      if (res.requiresTwoFactor) {
        setNeeds2FA(true);
        return;
      }
      if (res.accessToken) {
        await saveToken(res.accessToken);
        router.replace("/(tabs)");
      }
    } catch (err) {
      Alert.alert("Login failed", err instanceof Error ? err.message : "Invalid credentials");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.brand}>GramOSS</Text>
      {!needs2FA ? (
        <>
          <TextInput
            value={identifier}
            onChangeText={setIdentifier}
            placeholder="Username or email"
            placeholderTextColor="#737373"
            autoCapitalize="none"
            style={styles.input}
          />
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Password"
            placeholderTextColor="#737373"
            secureTextEntry
            style={styles.input}
          />
        </>
      ) : (
        <TextInput
          value={totpCode}
          onChangeText={setTotpCode}
          placeholder="6-digit 2FA code"
          placeholderTextColor="#737373"
          style={styles.input}
        />
      )}

      <TouchableOpacity onPress={handleLogin} style={styles.btn}>
        <Text style={styles.btnText}>{needs2FA ? "Verify 2FA" : "Log in"}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000", justifyContent: "center", padding: 24, gap: 12 },
  brand: { color: "#fff", fontSize: 32, fontWeight: "700", textAlign: "center", marginBottom: 20 },
  input: {
    backgroundColor: "#121212",
    borderColor: "#262626",
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    color: "#fff",
  },
  btn: { backgroundColor: "#0095F6", borderRadius: 8, paddingVertical: 14, alignItems: "center", marginTop: 6 },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 15 },
});
