import React, { useEffect, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import type { NotificationDTO } from "@gramoss/shared";
import { apiRequest } from "../src/lib/api";

export default function MobileNotificationsScreen() {
  const [items, setItems] = useState<NotificationDTO[]>([]);

  useEffect(() => {
    void apiRequest<{ notifications: NotificationDTO[] }>("/api/notifications")
      .then((d) => setItems(d.notifications))
      .catch(() => {});
  }, []);

  return (
    <View style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={<Text style={styles.empty}>No notifications yet.</Text>}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={styles.text}>
              <Text style={styles.actor}>{item.actor.username} </Text>
              {item.message}
            </Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  empty: { color: "#A8A8A8", textAlign: "center", marginTop: 48 },
  row: { paddingHorizontal: 16, paddingVertical: 12 },
  text: { color: "#fff", fontSize: 14 },
  actor: { fontWeight: "700" },
});
