import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import type { ConversationDTO, PostDTO } from "@gramoss/shared";
import { apiRequest } from "../lib/api";

export function SharePostModal({
  post,
  visible,
  onClose,
}: {
  post: PostDTO | null;
  visible: boolean;
  onClose: () => void;
}) {
  const [conversations, setConversations] = useState<ConversationDTO[]>([]);
  const [usernameInput, setUsernameInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sentKeys, setSentKeys] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setSentKeys({});
    setError(null);
    setLoading(true);
    void apiRequest<{ conversations: ConversationDTO[] }>("/api/direct/conversations")
      .then((d) => setConversations(d.conversations ?? []))
      .catch(() => setConversations([]))
      .finally(() => setLoading(false));
  }, [visible]);

  if (!post) return null;

  const sendToConversation = async (conversationId: string, key: string) => {
    try {
      await apiRequest(`/api/direct/conversations/${conversationId}/messages`, {
        method: "POST",
        body: JSON.stringify({ sharedPostId: post.id }),
      });
      setSentKeys((prev) => ({ ...prev, [key]: true }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not share post");
    }
  };

  const sendToUsername = async () => {
    const clean = usernameInput.trim().replace(/^@/, "");
    if (!clean) return;
    setError(null);
    try {
      const created = await apiRequest<{ conversationId: string }>(
        "/api/direct/conversations",
        {
          method: "POST",
          body: JSON.stringify({ recipientUsername: clean }),
        }
      );
      await sendToConversation(created.conversationId, `user:${clean}`);
      setUsernameInput("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "User not found");
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Share to Direct</Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.closeText}>Done</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.usernameRow}>
            <TextInput
              value={usernameInput}
              onChangeText={setUsernameInput}
              placeholder="Send to @username..."
              placeholderTextColor="#737373"
              autoCapitalize="none"
              style={styles.input}
            />
            <TouchableOpacity onPress={sendToUsername} style={styles.sendBtn}>
              <Text style={styles.sendBtnText}>Send</Text>
            </TouchableOpacity>
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          {loading ? (
            <ActivityIndicator color="#fff" style={{ marginVertical: 20 }} />
          ) : (
            <FlatList
              data={conversations}
              keyExtractor={(item) => item.id}
              ListEmptyComponent={
                <Text style={styles.empty}>Enter a username above to share this post.</Text>
              }
              renderItem={({ item }) => {
                const peer = item.participants[0];
                if (!peer) return null;
                const sent = Boolean(sentKeys[item.id]);
                return (
                  <View style={styles.row}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.peerName}>{peer.username}</Text>
                      <Text style={styles.peerSub}>{peer.displayName}</Text>
                    </View>
                    <TouchableOpacity
                      disabled={sent}
                      onPress={() => void sendToConversation(item.id, item.id)}
                      style={[styles.sendBtn, sent && styles.sentBtn]}
                    >
                      <Text style={styles.sendBtnText}>{sent ? "Sent" : "Send"}</Text>
                    </TouchableOpacity>
                  </View>
                );
              }}
            />
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.65)",
  },
  sheet: {
    maxHeight: "75%",
    backgroundColor: "#1C1C1E",
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    padding: 16,
    gap: 12,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: { color: "#fff", fontSize: 16, fontWeight: "700" },
  closeText: { color: "#0095F6", fontSize: 15, fontWeight: "600" },
  usernameRow: { flexDirection: "row", gap: 8, alignItems: "center" },
  input: {
    flex: 1,
    backgroundColor: "#121212",
    borderColor: "#333",
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: "#fff",
    fontSize: 14,
  },
  errorText: { color: "#ED4956", fontSize: 12 },
  empty: { color: "#A8A8A8", textAlign: "center", paddingVertical: 24, fontSize: 13 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
  },
  peerName: { color: "#fff", fontSize: 14, fontWeight: "600" },
  peerSub: { color: "#A8A8A8", fontSize: 12 },
  sendBtn: {
    backgroundColor: "#0095F6",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  sentBtn: { backgroundColor: "#363636" },
  sendBtnText: { color: "#fff", fontSize: 13, fontWeight: "600" },
});
