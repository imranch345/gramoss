import React, { useEffect, useState } from "react";
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import type { ConversationDTO } from "@gramoss/shared";
import { apiRequest } from "../../src/lib/api";

export default function MobileDirectScreen() {
  const [conversations, setConversations] = useState<ConversationDTO[]>([]);

  useEffect(() => {
    void apiRequest<{ conversations: ConversationDTO[] }>("/api/direct/conversations")
      .then((d) => setConversations(d.conversations))
      .catch(() => {});
  }, []);

  return (
    <View style={styles.container}>
      <FlatList
        data={conversations}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={
          <Text style={styles.empty}>No direct conversations yet.</Text>
        }
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.row}>
            <View style={styles.avatarFallback}>
              <Text style={styles.avatarInitials}>
                {(item.participants[0]?.username ?? "DM").slice(0, 2).toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>
                {item.participants[0]?.displayName || item.participants[0]?.username}
              </Text>
              <Text numberOfLines={1} style={styles.preview}>
                {item.lastMessage?.text || "Active now"}
              </Text>
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  empty: { color: "#A8A8A8", textAlign: "center", marginTop: 48 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  avatarFallback: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#262626",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitials: { color: "#fff", fontWeight: "700" },
  name: { color: "#fff", fontWeight: "600", fontSize: 14 },
  preview: { color: "#A8A8A8", fontSize: 12, marginTop: 2 },
});
