import React, { useCallback, useEffect, useState } from "react";
import {
  FlatList,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import {
  formatCompactCount,
  formatRelativeTime,
  IG_COLORS,
  type PostDTO,
  type StoryGroupDTO,
} from "@gramoss/shared";
import { apiRequest } from "../../src/lib/api";
import { SharePostModal } from "../../src/components/SharePostModal";

export default function MobileFeedScreen() {
  const router = useRouter();
  const [posts, setPosts] = useState<PostDTO[]>([]);
  const [stories, setStories] = useState<StoryGroupDTO[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [sharePost, setSharePost] = useState<PostDTO | null>(null);

  const loadFeed = useCallback(async () => {
    try {
      const data = await apiRequest<{ posts: PostDTO[]; stories: StoryGroupDTO[] }>(
        "/api/feed"
      );
      setPosts(data.posts);
      setStories(data.stories);
    } catch {
      // Offline / backend not running yet
    }
  }, []);

  useEffect(() => {
    void loadFeed();
  }, [loadFeed]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadFeed();
    setRefreshing(false);
  };

  const toggleLike = async (post: PostDTO) => {
    try {
      const res = await apiRequest<{ isLiked: boolean; likesCount: number }>(
        `/api/posts/${post.id}/like`,
        { method: "POST" }
      );
      setPosts((prev) =>
        prev.map((p) =>
          p.id === post.id ? { ...p, isLiked: res.isLiked, likesCount: res.likesCount } : p
        )
      );
    } catch {
      router.push("/login");
    }
  };

  const toggleSave = async (post: PostDTO) => {
    try {
      const res = await apiRequest<{ isSaved: boolean }>(`/api/posts/${post.id}/save`, {
        method: "POST",
      });
      setPosts((prev) =>
        prev.map((p) => (p.id === post.id ? { ...p, isSaved: res.isSaved } : p))
      );
    } catch {
      router.push("/login");
    }
  };

  const toggleRepost = async (post: PostDTO) => {
    try {
      const res = await apiRequest<{ isReposted: boolean; repostsCount: number }>(
        `/api/posts/${post.id}/repost`,
        { method: "POST" }
      );
      setPosts((prev) =>
        prev.map((p) =>
          p.id === post.id
            ? { ...p, isReposted: res.isReposted, repostsCount: res.repostsCount }
            : p
        )
      );
    } catch {
      router.push("/login");
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Top Bar */}
      <View style={styles.header}>
        <Text style={styles.brand}>GramOSS</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={() => router.push("/notifications")}>
            <Ionicons name="heart-outline" size={24} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.push("/direct")}>
            <Ionicons name="paper-plane-outline" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={posts}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />
        }
        ListHeaderComponent={
          stories.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.storiesRow}
              contentContainerStyle={{ paddingHorizontal: 12, gap: 14 }}
            >
              {stories.map((g) => (
                <View key={g.author.id} style={styles.storyItem}>
                  <View
                    style={[
                      styles.storyRing,
                      { borderColor: g.hasUnviewed ? "#D62976" : "#363636" },
                    ]}
                  >
                    <Image
                      source={{
                        uri:
                          g.author.avatarUrl ||
                          "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120",
                      }}
                      style={styles.storyAvatar}
                    />
                  </View>
                  <Text numberOfLines={1} style={styles.storyUser}>
                    {g.author.username}
                  </Text>
                </View>
              ))}
            </ScrollView>
          ) : null
        }
        renderItem={({ item }) => (
          <View style={styles.postCard}>
            <View style={styles.postHeader}>
              <View style={styles.postAuthorRow}>
                <Image
                  source={{
                    uri:
                      item.author.avatarUrl ||
                      "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120",
                  }}
                  style={styles.postAvatar}
                />
                <View>
                  <Text style={styles.postUsername}>{item.author.username}</Text>
                  {item.location ? (
                    <Text style={styles.postLocation}>{item.location}</Text>
                  ) : null}
                </View>
              </View>
              <Ionicons name="ellipsis-horizontal" size={20} color="#fff" />
            </View>

            {item.media[0] ? (
              <Image source={{ uri: item.media[0].url }} style={styles.postMedia} />
            ) : null}

            <View style={styles.actionsRow}>
              <View style={styles.actionsLeft}>
                <TouchableOpacity onPress={() => toggleLike(item)}>
                  <Ionicons
                    name={item.isLiked ? "heart" : "heart-outline"}
                    size={26}
                    color={item.isLiked ? IG_COLORS.dark.danger : "#fff"}
                  />
                </TouchableOpacity>
                <Ionicons name="chatbubble-outline" size={24} color="#fff" />
                <TouchableOpacity
                  onPress={() => void toggleRepost(item)}
                  style={styles.repostBtn}
                >
                  <Ionicons
                    name="repeat"
                    size={24}
                    color={item.isReposted ? "#0095F6" : "#fff"}
                  />
                  {item.repostsCount > 0 ? (
                    <Text
                      style={[
                        styles.repostCount,
                        item.isReposted && { color: "#0095F6" },
                      ]}
                    >
                      {formatCompactCount(item.repostsCount)}
                    </Text>
                  ) : null}
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setSharePost(item)}>
                  <Ionicons name="paper-plane-outline" size={24} color="#fff" />
                </TouchableOpacity>
              </View>
              <TouchableOpacity onPress={() => toggleSave(item)}>
                <Ionicons
                  name={item.isSaved ? "bookmark" : "bookmark-outline"}
                  size={24}
                  color="#fff"
                />
              </TouchableOpacity>
            </View>

            {!item.hideLikeAndViewCounts ? (
              <Text style={styles.likesText}>{item.likesCount.toLocaleString()} likes</Text>
            ) : null}

            {item.caption ? (
              <Text style={styles.captionText}>
                <Text style={styles.postUsername}>{item.author.username} </Text>
                {item.caption}
              </Text>
            ) : null}

            <Text style={styles.timeText}>{formatRelativeTime(item.createdAt)}</Text>
          </View>
        )}
      />
      <SharePostModal
        post={sharePost}
        visible={Boolean(sharePost)}
        onClose={() => setSharePost(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  header: {
    height: 48,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#262626",
  },
  brand: { color: "#fff", fontSize: 22, fontWeight: "700", letterSpacing: -0.5 },
  headerActions: { flexDirection: "row", gap: 18 },
  storiesRow: { paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "#262626" },
  storyItem: { width: 68, alignItems: "center", gap: 4 },
  storyRing: { width: 64, height: 64, borderRadius: 32, borderWidth: 2.5, padding: 2 },
  storyAvatar: { width: "100%", height: "100%", borderRadius: 30 },
  storyUser: { color: "#fff", fontSize: 11 },
  postCard: { marginBottom: 18 },
  postHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  postAuthorRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  postAvatar: { width: 32, height: 32, borderRadius: 16 },
  postUsername: { color: "#fff", fontWeight: "600", fontSize: 13 },
  postLocation: { color: "#A8A8A8", fontSize: 11 },
  postMedia: { width: "100%", aspectRatio: 1, backgroundColor: "#121212" },
  actionsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingTop: 10,
  },
  actionsLeft: { flexDirection: "row", alignItems: "center", gap: 16 },
  repostBtn: { flexDirection: "row", alignItems: "center", gap: 4 },
  repostCount: { color: "#fff", fontSize: 12, fontWeight: "600" },
  likesText: { color: "#fff", fontWeight: "600", fontSize: 13, paddingHorizontal: 12, marginTop: 6 },
  captionText: { color: "#fff", fontSize: 13, paddingHorizontal: 12, marginTop: 4, lineHeight: 18 },
  timeText: { color: "#A8A8A8", fontSize: 11, paddingHorizontal: 12, marginTop: 4 },
});
