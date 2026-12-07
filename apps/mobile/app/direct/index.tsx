import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  FlatList,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import type { ConversationDTO, MessageDTO, NoteDTO } from "@gramoss/shared";
import { apiRequest } from "../../src/lib/api";
import { useMobileAuth } from "../../src/lib/auth-context";

export default function MobileDirectScreen() {
  const { user } = useMobileAuth();
  const [conversations, setConversations] = useState<ConversationDTO[]>([]);
  const [notes, setNotes] = useState<NoteDTO[]>([]);
  const [activeConvo, setActiveConvo] = useState<ConversationDTO | null>(null);
  const [messages, setMessages] = useState<MessageDTO[]>([]);
  const [draft, setDraft] = useState("");
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState("");
  const latestMessageRef = useRef<string | null>(null);

  const loadInbox = useCallback(async () => {
    try {
      const [convosData, notesData] = await Promise.all([
        apiRequest<{ conversations: ConversationDTO[] }>("/api/direct/conversations"),
        apiRequest<{ notes: NoteDTO[] }>("/api/notes").catch(() => ({ notes: [] })),
      ]);
      setConversations(convosData.conversations ?? []);
      setNotes(notesData.notes ?? []);
    } catch {
      // ignore offline
    }
  }, []);

  useEffect(() => {
    void loadInbox();
  }, [loadInbox]);

  useEffect(() => {
    latestMessageRef.current = messages[messages.length - 1]?.createdAt ?? null;
  }, [messages]);

  useEffect(() => {
    if (!activeConvo) return;
    latestMessageRef.current = null;
    let cancelled = false;

    void apiRequest<{ messages: MessageDTO[] }>(
      `/api/direct/conversations/${activeConvo.id}/messages`
    )
      .then((d) => {
        if (!cancelled) setMessages(d.messages ?? []);
      })
      .catch(() => {});

    const timer = setInterval(() => {
      const after = latestMessageRef.current;
      const qs = after ? `?after=${encodeURIComponent(after)}` : "";
      void apiRequest<{ messages: MessageDTO[] }>(
        `/api/direct/conversations/${activeConvo.id}/messages${qs}`
      )
        .then((d) => {
          if (cancelled || !d.messages?.length) return;
          setMessages((prev) => {
            const seen = new Set(prev.map((m) => m.id));
            const next = d.messages.filter((m) => !seen.has(m.id));
            return next.length > 0 ? [...prev, ...next] : prev;
          });
        })
        .catch(() => {});
    }, 2500);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [activeConvo]);

  const handleSend = async () => {
    const clean = draft.trim();
    if (!clean || !activeConvo) return;
    setDraft("");
    try {
      const res = await apiRequest<{ message: MessageDTO }>(
        `/api/direct/conversations/${activeConvo.id}/messages`,
        {
          method: "POST",
          body: JSON.stringify({ text: clean }),
        }
      );
      setMessages((prev) => [...prev, res.message]);
    } catch {
      // ignore
    }
  };

  const handleSaveNote = async () => {
    const clean = noteDraft.trim().slice(0, 60);
    if (!clean) {
      await apiRequest("/api/notes", { method: "DELETE" }).catch(() => {});
    } else {
      await apiRequest("/api/notes", {
        method: "POST",
        body: JSON.stringify({ text: clean }),
      }).catch(() => {});
    }
    setNoteModalOpen(false);
    void loadInbox();
  };

  const ownNote = notes.find((n) => n.userId === user?.id) ?? null;

  if (activeConvo) {
    const peer = activeConvo.participants[0];
    return (
      <View style={styles.container}>
        <View style={styles.threadHeader}>
          <TouchableOpacity onPress={() => setActiveConvo(null)}>
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>
          <Text style={styles.threadTitle}>
            {peer?.displayName || peer?.username || "Chat"}
          </Text>
          <View style={{ width: 36 }} />
        </View>

        <FlatList
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 14, gap: 10 }}
          renderItem={({ item }) => {
            const isSelf = item.senderId === user?.id;
            return (
              <View style={[styles.msgAlign, isSelf ? styles.msgRight : styles.msgLeft]}>
                {item.sharedPost ? (
                  <View style={styles.sharedCard}>
                    <Text style={styles.sharedAuthor}>@{item.sharedPost.author.username}</Text>
                    {item.sharedPost.media[0] ? (
                      <Image
                        source={{ uri: item.sharedPost.media[0].url }}
                        style={styles.sharedImage}
                      />
                    ) : null}
                    {item.sharedPost.caption ? (
                      <Text numberOfLines={2} style={styles.sharedCaption}>
                        {item.sharedPost.caption}
                      </Text>
                    ) : null}
                  </View>
                ) : (
                  <View style={[styles.bubble, isSelf ? styles.bubbleSelf : styles.bubbleOther]}>
                    <Text style={styles.bubbleText}>{item.text || "Media attachment"}</Text>
                  </View>
                )}
              </View>
            );
          }}
        />

        <View style={styles.composerRow}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Message..."
            placeholderTextColor="#737373"
            style={styles.composerInput}
          />
          <TouchableOpacity onPress={handleSend} style={styles.sendBtn}>
            <Text style={styles.sendText}>Send</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.notesRow}
      >
        <TouchableOpacity
          onPress={() => {
            setNoteDraft(ownNote?.text ?? "");
            setNoteModalOpen(true);
          }}
          style={styles.noteChip}
        >
          <View style={styles.notePill}>
            <Text numberOfLines={1} style={styles.notePillText}>
              {ownNote?.text || "Note..."}
            </Text>
          </View>
          <Text style={styles.noteAuthor}>Your note</Text>
        </TouchableOpacity>

        {notes
          .filter((n) => n.userId !== user?.id)
          .map((n) => (
            <View key={n.id} style={styles.noteChip}>
              <View style={styles.notePill}>
                <Text numberOfLines={1} style={styles.notePillText}>
                  {n.text}
                </Text>
              </View>
              <Text numberOfLines={1} style={styles.noteAuthor}>
                {n.author.username}
              </Text>
            </View>
          ))}
      </ScrollView>

      <FlatList
        data={conversations}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={
          <Text style={styles.empty}>No direct conversations yet.</Text>
        }
        renderItem={({ item }) => (
          <TouchableOpacity onPress={() => setActiveConvo(item)} style={styles.row}>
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
                {item.lastMessage?.text ||
                  (item.lastMessage?.sharedPostId ? "Shared a post" : "Active now")}
              </Text>
            </View>
          </TouchableOpacity>
        )}
      />

      <Modal
        visible={noteModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setNoteModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.threadTitle}>New Note (24h)</Text>
            <TextInput
              value={noteDraft}
              onChangeText={setNoteDraft}
              maxLength={60}
              placeholder="Share a thought..."
              placeholderTextColor="#737373"
              style={styles.composerInput}
            />
            <View style={{ flexDirection: "row", gap: 10 }}>
              <TouchableOpacity
                onPress={() => setNoteModalOpen(false)}
                style={[styles.sendBtn, { flex: 1, backgroundColor: "#262626" }]}
              >
                <Text style={styles.sendText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSaveNote}
                style={[styles.sendBtn, { flex: 1 }]}
              >
                <Text style={styles.sendText}>Share</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  notesRow: { paddingHorizontal: 14, paddingVertical: 12, gap: 14 },
  noteChip: { width: 78, alignItems: "center", gap: 6 },
  notePill: {
    backgroundColor: "#262626",
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 6,
    width: "100%",
    alignItems: "center",
  },
  notePillText: { color: "#fff", fontSize: 11 },
  noteAuthor: { color: "#A8A8A8", fontSize: 11 },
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
  threadHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#262626",
  },
  backText: { color: "#0095F6", fontWeight: "600", fontSize: 14 },
  threadTitle: { color: "#fff", fontWeight: "700", fontSize: 16 },
  msgAlign: { width: "100%" },
  msgRight: { alignItems: "flex-end" },
  msgLeft: { alignItems: "flex-start" },
  bubble: { maxWidth: "75%", borderRadius: 18, paddingHorizontal: 14, paddingVertical: 9 },
  bubbleSelf: { backgroundColor: "#3797F0" },
  bubbleOther: { backgroundColor: "#262626" },
  bubbleText: { color: "#fff", fontSize: 14 },
  sharedCard: {
    width: 210,
    backgroundColor: "#1C1C1E",
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#333",
  },
  sharedAuthor: { color: "#fff", fontWeight: "600", fontSize: 12, padding: 8 },
  sharedImage: { width: "100%", height: 180 },
  sharedCaption: { color: "#A8A8A8", fontSize: 12, padding: 8 },
  composerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#262626",
  },
  composerInput: {
    flex: 1,
    backgroundColor: "#121212",
    borderColor: "#333",
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 9,
    color: "#fff",
  },
  sendBtn: {
    backgroundColor: "#0095F6",
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 9,
    alignItems: "center",
  },
  sendText: { color: "#fff", fontWeight: "700", fontSize: 13 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.75)",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: { backgroundColor: "#1C1C1E", borderRadius: 16, padding: 16, gap: 12 },
});
