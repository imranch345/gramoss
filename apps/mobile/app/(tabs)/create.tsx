import React, { useState } from "react";
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { apiRequest } from "../../src/lib/api";

export default function MobileCreateScreen() {
  const router = useRouter();
  const [mediaUrl, setMediaUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [location, setLocation] = useState("");
  const [taggedPeople, setTaggedPeople] = useState("");
  const [isReel, setIsReel] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handlePublish = async () => {
    if (!mediaUrl.trim()) {
      Alert.alert("Media required", "Enter a photo or video URL");
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest("/api/posts", {
        method: "POST",
        body: JSON.stringify({
          caption,
          location: location || undefined,
          aspectRatio: isReel ? "9:16" : "1:1",
          isReel,
          taggedUsernames: taggedPeople
            .split(",")
            .map((u) => u.trim().replace(/^@/, ""))
            .filter(Boolean),
          media: [{ url: mediaUrl.trim(), type: "IMAGE" }],
        }),
      });
      setMediaUrl("");
      setCaption("");
      setLocation("");
      setTaggedPeople("");
      router.replace("/(tabs)");
    } catch (err) {
      Alert.alert("Error", err instanceof Error ? err.message : "Could not publish post");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <Text style={styles.title}>New Post</Text>
      <TextInput
        value={mediaUrl}
        onChangeText={setMediaUrl}
        placeholder="Media URL (https://...)"
        placeholderTextColor="#737373"
        style={styles.input}
      />
      <TextInput
        value={caption}
        onChangeText={setCaption}
        placeholder="Write a caption..."
        placeholderTextColor="#737373"
        multiline
        style={[styles.input, { height: 96, textAlignVertical: "top" }]}
      />
      <TextInput
        value={location}
        onChangeText={setLocation}
        placeholder="Add location"
        placeholderTextColor="#737373"
        style={styles.input}
      />
      <TextInput
        value={taggedPeople}
        onChangeText={setTaggedPeople}
        placeholder="Tag people (comma-separated usernames)"
        placeholderTextColor="#737373"
        autoCapitalize="none"
        style={styles.input}
      />

      <View style={styles.toggleRow}>
        <TouchableOpacity
          onPress={() => setIsReel(false)}
          style={[styles.chip, !isReel && styles.chipActive]}
        >
          <Text style={styles.chipText}>Post</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setIsReel(true)}
          style={[styles.chip, isReel && styles.chipActive]}
        >
          <Text style={styles.chipText}>Reel</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        onPress={handlePublish}
        disabled={submitting}
        style={styles.publishBtn}
      >
        <Text style={styles.publishText}>{submitting ? "Sharing..." : "Share"}</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000", padding: 16, gap: 12 },
  title: { color: "#fff", fontSize: 20, fontWeight: "700", marginBottom: 8 },
  input: {
    backgroundColor: "#121212",
    borderColor: "#262626",
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    color: "#fff",
    fontSize: 14,
  },
  toggleRow: { flexDirection: "row", gap: 10 },
  chip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: "#121212",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#262626",
  },
  chipActive: { borderColor: "#0095F6", backgroundColor: "rgba(0,149,246,0.18)" },
  chipText: { color: "#fff", fontWeight: "600" },
  publishBtn: {
    marginTop: 8,
    backgroundColor: "#0095F6",
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
  },
  publishText: { color: "#fff", fontWeight: "700", fontSize: 15 },
});
