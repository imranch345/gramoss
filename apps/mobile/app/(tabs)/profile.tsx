import React, { useCallback, useEffect, useState } from "react";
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
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import type {
  PostDTO,
  ProfileDetail,
  StoryHighlightDTO,
  StoryItemDTO,
  UserSummary,
} from "@gramoss/shared";
import { apiRequest } from "../../src/lib/api";
import { useMobileAuth } from "../../src/lib/auth-context";

type MobileProfileTab = "posts" | "reels" | "saved" | "reposts" | "tagged";

export default function MobileProfileScreen() {
  const router = useRouter();
  const { user, logout } = useMobileAuth();
  const [profile, setProfile] = useState<ProfileDetail | null>(null);
  const [posts, setPosts] = useState<PostDTO[]>([]);
  const [savedPosts, setSavedPosts] = useState<PostDTO[]>([]);
  const [repostedPosts, setRepostedPosts] = useState<PostDTO[]>([]);
  const [taggedPosts, setTaggedPosts] = useState<PostDTO[]>([]);
  const [highlights, setHighlights] = useState<StoryHighlightDTO[]>([]);
  const [tab, setTab] = useState<MobileProfileTab>("posts");

  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState("");
  const [highlightModalOpen, setHighlightModalOpen] = useState(false);
  const [highlightTitle, setHighlightTitle] = useState("");
  const [availableStories, setAvailableStories] = useState<StoryItemDTO[]>([]);
  const [selectedStoryIds, setSelectedStoryIds] = useState<string[]>([]);
  const [activeHighlight, setActiveHighlight] = useState<StoryHighlightDTO | null>(null);
  const [mutedModalOpen, setMutedModalOpen] = useState(false);
  const [mutedUsers, setMutedUsers] = useState<UserSummary[]>([]);

  const loadProfile = useCallback(async () => {
    if (!user) return;
    try {
      const d = await apiRequest<{
        profile: ProfileDetail;
        posts: PostDTO[];
        savedPosts: PostDTO[];
        repostedPosts?: PostDTO[];
        taggedPosts?: PostDTO[];
        highlights?: StoryHighlightDTO[];
      }>(`/api/users/${encodeURIComponent(user.username)}`);
      setProfile(d.profile);
      setPosts(d.posts);
      setSavedPosts(d.savedPosts);
      setRepostedPosts(d.repostedPosts ?? []);
      setTaggedPosts(d.taggedPosts ?? []);
      setHighlights(d.highlights ?? []);
    } catch {
      // ignore offline
    }
  }, [user]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const handleSaveNote = async () => {
    const trimmed = noteDraft.trim().slice(0, 60);
    if (!trimmed) {
      await apiRequest("/api/notes", { method: "DELETE" }).catch(() => {});
    } else {
      await apiRequest("/api/notes", {
        method: "POST",
        body: JSON.stringify({ text: trimmed }),
      }).catch(() => {});
    }
    setNoteModalOpen(false);
    void loadProfile();
  };

  const openHighlightCreator = async () => {
    setHighlightTitle("");
    setSelectedStoryIds([]);
    setHighlightModalOpen(true);
    try {
      const data = await apiRequest<{ availableStories?: StoryItemDTO[] }>(
        "/api/highlights"
      );
      setAvailableStories(data.availableStories ?? []);
    } catch {
      setAvailableStories([]);
    }
  };

  const createHighlight = async () => {
    if (!highlightTitle.trim() || selectedStoryIds.length === 0) return;
    try {
      const res = await apiRequest<{ highlight: StoryHighlightDTO }>("/api/highlights", {
        method: "POST",
        body: JSON.stringify({
          title: highlightTitle.trim(),
          storyIds: selectedStoryIds,
        }),
      });
      setHighlights((prev) => [res.highlight, ...prev]);
      setHighlightModalOpen(false);
    } catch {
      // ignore
    }
  };

  const openMutedModal = async () => {
    setMutedModalOpen(true);
    try {
      const d = await apiRequest<{ mutedUsers: UserSummary[] }>("/api/users/muted");
      setMutedUsers(d.mutedUsers ?? []);
    } catch {
      setMutedUsers([]);
    }
  };

  const unmuteUser = async (targetUsername: string) => {
    await apiRequest(`/api/users/${encodeURIComponent(targetUsername)}/mute`, {
      method: "POST",
    }).catch(() => {});
    setMutedUsers((prev) => prev.filter((u) => u.username !== targetUsername));
  };

  if (!user) {
    return (
      <SafeAreaView style={[styles.container, styles.center]}>
        <Text style={styles.username}>Sign in to view your profile</Text>
        <TouchableOpacity onPress={() => router.push("/login")} style={styles.loginBtn}>
          <Text style={styles.loginBtnText}>Log in</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const displayedPosts =
    tab === "reels"
      ? posts.filter((p) => p.isReel)
      : tab === "saved"
        ? savedPosts
        : tab === "reposts"
          ? repostedPosts
          : tab === "tagged"
            ? taggedPosts
            : posts;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.topBar}>
        <Text style={styles.topUsername}>{user.username}</Text>
        <View style={styles.topActions}>
          <TouchableOpacity onPress={() => void openMutedModal()}>
            <Ionicons name="volume-mute-outline" size={22} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity onPress={logout}>
            <Text style={styles.logoutText}>Log out</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.headerRow}>
        <View style={styles.avatarWrap}>
          <TouchableOpacity
            onPress={() => {
              setNoteDraft(profile?.note?.text ?? "");
              setNoteModalOpen(true);
            }}
            style={styles.noteBubble}
          >
            <Text numberOfLines={1} style={styles.noteBubbleText}>
              {profile?.note?.text || "Note..."}
            </Text>
          </TouchableOpacity>
          <Image
            source={{
              uri:
                user.avatarUrl ||
                "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200",
            }}
            style={styles.avatar}
          />
        </View>
        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statVal}>{profile?.postsCount ?? 0}</Text>
            <Text style={styles.statLabel}>posts</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statVal}>{profile?.followersCount ?? 0}</Text>
            <Text style={styles.statLabel}>followers</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statVal}>{profile?.followingCount ?? 0}</Text>
            <Text style={styles.statLabel}>following</Text>
          </View>
        </View>
      </View>

      <View style={styles.bioSection}>
        <Text style={styles.displayName}>{profile?.displayName ?? user.displayName}</Text>
        {profile?.bio ? <Text style={styles.bioText}>{profile.bio}</Text> : null}
      </View>

      {/* Story Highlights Strip */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.highlightsRow}
      >
        {highlights.map((h) => (
          <TouchableOpacity
            key={h.id}
            onPress={() => setActiveHighlight(h)}
            style={styles.highlightItem}
          >
            <View style={styles.highlightRing}>
              {h.coverUrl ? (
                <Image source={{ uri: h.coverUrl }} style={styles.highlightCover} />
              ) : (
                <Ionicons name="sparkles" size={22} color="#A8A8A8" />
              )}
            </View>
            <Text numberOfLines={1} style={styles.highlightTitle}>
              {h.title}
            </Text>
          </TouchableOpacity>
        ))}

        <TouchableOpacity
          onPress={() => void openHighlightCreator()}
          style={styles.highlightItem}
        >
          <View style={styles.highlightRing}>
            <Ionicons name="add" size={26} color="#A8A8A8" />
          </View>
          <Text style={styles.highlightTitle}>New</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Profile Tabs */}
      <View style={styles.tabsRow}>
        {(
          [
            ["posts", "grid-outline"],
            ["reels", "film-outline"],
            ["saved", "bookmark-outline"],
            ["reposts", "repeat"],
            ["tagged", "person-outline"],
          ] as const
        ).map(([key, icon]) => (
          <TouchableOpacity
            key={key}
            onPress={() => setTab(key)}
            style={[styles.tabBtn, tab === key && styles.tabBtnActive]}
          >
            <Ionicons name={icon} size={22} color={tab === key ? "#fff" : "#737373"} />
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={displayedPosts}
        numColumns={3}
        keyExtractor={(item) => item.id}
        columnWrapperStyle={{ gap: 2 }}
        contentContainerStyle={{ gap: 2, paddingTop: 2 }}
        ListEmptyComponent={<Text style={styles.emptyTab}>No {tab} yet.</Text>}
        renderItem={({ item }) => (
          <View style={styles.tile}>
            {item.media[0] ? (
              <Image source={{ uri: item.media[0].url }} style={styles.tileImage} />
            ) : null}
          </View>
        )}
      />

      {/* 24h Note Modal */}
      <Modal
        visible={noteModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setNoteModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>New 24h Note</Text>
            <TextInput
              value={noteDraft}
              onChangeText={setNoteDraft}
              maxLength={60}
              placeholder="Share a thought..."
              placeholderTextColor="#737373"
              style={styles.modalInput}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={() => setNoteModalOpen(false)}
                style={styles.cancelBtn}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleSaveNote} style={styles.saveBtn}>
                <Text style={styles.saveText}>Share</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* New Highlight Modal */}
      <Modal
        visible={highlightModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setHighlightModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>New Highlight</Text>
            <TextInput
              value={highlightTitle}
              onChangeText={setHighlightTitle}
              maxLength={40}
              placeholder="Highlight name"
              placeholderTextColor="#737373"
              style={styles.modalInput}
            />
            {availableStories.length === 0 ? (
              <Text style={styles.emptyModalText}>No stories available yet.</Text>
            ) : (
              <ScrollView horizontal style={{ maxHeight: 110 }}>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  {availableStories.map((s) => {
                    const selected = selectedStoryIds.includes(s.id);
                    return (
                      <TouchableOpacity
                        key={s.id}
                        onPress={() =>
                          setSelectedStoryIds((prev) =>
                            prev.includes(s.id)
                              ? prev.filter((id) => id !== s.id)
                              : [...prev, s.id]
                          )
                        }
                        style={[
                          styles.storyThumbWrap,
                          selected && styles.storyThumbSelected,
                        ]}
                      >
                        <Image source={{ uri: s.mediaUrl }} style={styles.storyThumb} />
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>
            )}
            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={() => setHighlightModalOpen(false)}
                style={styles.cancelBtn}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={createHighlight} style={styles.saveBtn}>
                <Text style={styles.saveText}>Create</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Highlight Viewer Modal */}
      <Modal
        visible={Boolean(activeHighlight)}
        transparent
        animationType="fade"
        onRequestClose={() => setActiveHighlight(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.topBar}>
              <Text style={styles.modalTitle}>{activeHighlight?.title}</Text>
              <TouchableOpacity onPress={() => setActiveHighlight(null)}>
                <Text style={styles.saveText}>Close</Text>
              </TouchableOpacity>
            </View>
            {activeHighlight?.stories[0] ? (
              <Image
                source={{ uri: activeHighlight.stories[0].mediaUrl }}
                style={{ width: "100%", height: 280, borderRadius: 10 }}
              />
            ) : null}
          </View>
        </View>
      </Modal>

      {/* Muted Accounts Modal */}
      <Modal
        visible={mutedModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setMutedModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.topBar}>
              <Text style={styles.modalTitle}>Muted Accounts</Text>
              <TouchableOpacity onPress={() => setMutedModalOpen(false)}>
                <Text style={styles.saveText}>Done</Text>
              </TouchableOpacity>
            </View>
            {mutedUsers.length === 0 ? (
              <Text style={styles.emptyModalText}>You haven&apos;t muted anyone.</Text>
            ) : (
              mutedUsers.map((m) => (
                <View key={m.id} style={styles.mutedRow}>
                  <Text style={styles.displayName}>{m.username}</Text>
                  <TouchableOpacity
                    onPress={() => void unmuteUser(m.username)}
                    style={styles.cancelBtn}
                  >
                    <Text style={styles.cancelText}>Unmute</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  center: { alignItems: "center", justifyContent: "center", gap: 16 },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  topActions: { flexDirection: "row", alignItems: "center", gap: 16 },
  topUsername: { color: "#fff", fontSize: 20, fontWeight: "700" },
  logoutText: { color: "#ED4956", fontWeight: "600", fontSize: 13 },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 14,
    gap: 24,
  },
  avatarWrap: { position: "relative", alignItems: "center" },
  noteBubble: {
    position: "absolute",
    top: -14,
    zIndex: 2,
    maxWidth: 96,
    backgroundColor: "#262626",
    borderColor: "#363636",
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  noteBubbleText: { color: "#fff", fontSize: 11 },
  avatar: { width: 82, height: 82, borderRadius: 41 },
  statsRow: { flex: 1, flexDirection: "row", justifyContent: "space-around" },
  stat: { alignItems: "center" },
  statVal: { color: "#fff", fontWeight: "700", fontSize: 16 },
  statLabel: { color: "#A8A8A8", fontSize: 12 },
  bioSection: { paddingHorizontal: 16, paddingTop: 10 },
  displayName: { color: "#fff", fontWeight: "600", fontSize: 14 },
  bioText: { color: "#f5f5f5", fontSize: 13, marginTop: 2 },
  highlightsRow: { paddingHorizontal: 16, paddingVertical: 12, gap: 14 },
  highlightItem: { width: 68, alignItems: "center", gap: 4 },
  highlightRing: {
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: 1,
    borderColor: "#363636",
    backgroundColor: "#121212",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  highlightCover: { width: "100%", height: "100%" },
  highlightTitle: { color: "#fff", fontSize: 11 },
  tabsRow: {
    flexDirection: "row",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: "#262626",
  },
  tabBtn: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  tabBtnActive: { borderBottomColor: "#fff" },
  emptyTab: { color: "#A8A8A8", textAlign: "center", paddingTop: 32, fontSize: 13 },
  username: { color: "#fff", fontSize: 16, fontWeight: "600" },
  loginBtn: { backgroundColor: "#0095F6", paddingHorizontal: 24, paddingVertical: 10, borderRadius: 8 },
  loginBtnText: { color: "#fff", fontWeight: "600" },
  tile: { flex: 1 / 3, aspectRatio: 1, backgroundColor: "#121212" },
  tileImage: { width: "100%", height: "100%" },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.75)",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    backgroundColor: "#1C1C1E",
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  modalTitle: { color: "#fff", fontSize: 16, fontWeight: "700" },
  modalInput: {
    backgroundColor: "#121212",
    borderColor: "#333",
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: "#fff",
  },
  modalActions: { flexDirection: "row", gap: 10, marginTop: 4 },
  cancelBtn: {
    flex: 1,
    backgroundColor: "#262626",
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: "center",
  },
  cancelText: { color: "#fff", fontWeight: "600" },
  saveBtn: {
    flex: 1,
    backgroundColor: "#0095F6",
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: "center",
  },
  saveText: { color: "#fff", fontWeight: "700" },
  emptyModalText: { color: "#A8A8A8", textAlign: "center", paddingVertical: 14 },
  storyThumbWrap: { width: 64, height: 100, borderRadius: 8, overflow: "hidden", borderWidth: 2, borderColor: "transparent" },
  storyThumbSelected: { borderColor: "#0095F6" },
  storyThumb: { width: "100%", height: "100%" },
  mutedRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 6 },
});
