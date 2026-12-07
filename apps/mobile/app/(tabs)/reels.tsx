import React, { useEffect, useState } from "react";
import { Dimensions, FlatList, Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { formatCompactCount, IG_COLORS, type PostDTO } from "@gramoss/shared";
import { apiRequest } from "../../src/lib/api";
import { SharePostModal } from "../../src/components/SharePostModal";

const { height: WINDOW_HEIGHT } = Dimensions.get("window");

export default function MobileReelsScreen() {
  const router = useRouter();
  const [reels, setReels] = useState<PostDTO[]>([]);
  const [shareReel, setShareReel] = useState<PostDTO | null>(null);

  useEffect(() => {
    void apiRequest<{ reels: PostDTO[] }>("/api/reels")
      .then((d) => setReels(d.reels))
      .catch(() => {});
  }, []);

  const toggleLike = async (reel: PostDTO) => {
    try {
      const res = await apiRequest<{ isLiked: boolean; likesCount: number }>(
        `/api/posts/${reel.id}/like`,
        { method: "POST" }
      );
      setReels((prev) =>
        prev.map((r) =>
          r.id === reel.id ? { ...r, isLiked: res.isLiked, likesCount: res.likesCount } : r
        )
      );
    } catch {
      router.push("/login");
    }
  };

  const toggleRepost = async (reel: PostDTO) => {
    try {
      const res = await apiRequest<{ isReposted: boolean; repostsCount: number }>(
        `/api/posts/${reel.id}/repost`,
        { method: "POST" }
      );
      setReels((prev) =>
        prev.map((r) =>
          r.id === reel.id
            ? { ...r, isReposted: res.isReposted, repostsCount: res.repostsCount }
            : r
        )
      );
    } catch {
      router.push("/login");
    }
  };

  const toggleSave = async (reel: PostDTO) => {
    try {
      const res = await apiRequest<{ isSaved: boolean }>(`/api/posts/${reel.id}/save`, {
        method: "POST",
      });
      setReels((prev) =>
        prev.map((r) => (r.id === reel.id ? { ...r, isSaved: res.isSaved } : r))
      );
    } catch {
      router.push("/login");
    }
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={reels}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.reelPage}>
            {item.media[0] ? (
              <Image source={{ uri: item.media[0].url }} style={styles.reelImage} />
            ) : null}
            <View style={styles.overlayBottom}>
              <Text style={styles.username}>@{item.author.username}</Text>
              {item.caption ? <Text style={styles.caption}>{item.caption}</Text> : null}
            </View>
            <View style={styles.rail}>
              <TouchableOpacity
                onPress={() => void toggleLike(item)}
                style={styles.railBtn}
              >
                <Ionicons
                  name={item.isLiked ? "heart" : "heart-outline"}
                  size={28}
                  color={item.isLiked ? IG_COLORS.dark.danger : "#fff"}
                />
                <Text style={styles.railCount}>{formatCompactCount(item.likesCount)}</Text>
              </TouchableOpacity>
              <View style={styles.railBtn}>
                <Ionicons name="chatbubble-outline" size={26} color="#fff" />
                <Text style={styles.railCount}>{formatCompactCount(item.commentsCount)}</Text>
              </View>
              <TouchableOpacity
                onPress={() => void toggleRepost(item)}
                style={styles.railBtn}
              >
                <Ionicons
                  name="repeat"
                  size={26}
                  color={item.isReposted ? "#0095F6" : "#fff"}
                />
                {item.repostsCount > 0 ? (
                  <Text style={styles.railCount}>{formatCompactCount(item.repostsCount)}</Text>
                ) : null}
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setShareReel(item)}>
                <Ionicons name="paper-plane-outline" size={26} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => void toggleSave(item)}>
                <Ionicons
                  name={item.isSaved ? "bookmark" : "bookmark-outline"}
                  size={26}
                  color="#fff"
                />
              </TouchableOpacity>
            </View>
          </View>
        )}
      />
      <SharePostModal
        post={shareReel}
        visible={Boolean(shareReel)}
        onClose={() => setShareReel(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  reelPage: { height: WINDOW_HEIGHT - 54, position: "relative", backgroundColor: "#000" },
  reelImage: { width: "100%", height: "100%" },
  overlayBottom: {
    position: "absolute",
    left: 16,
    right: 76,
    bottom: 24,
  },
  username: { color: "#fff", fontWeight: "700", fontSize: 15, marginBottom: 4 },
  caption: { color: "#fff", fontSize: 13 },
  rail: {
    position: "absolute",
    right: 14,
    bottom: 28,
    alignItems: "center",
    gap: 18,
  },
  railBtn: { alignItems: "center", gap: 4 },
  railCount: { color: "#fff", fontSize: 12, fontWeight: "600" },
});
