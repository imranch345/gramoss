import React, { useEffect, useState } from "react";
import { Dimensions, FlatList, Image, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { formatCompactCount, type PostDTO } from "@gramoss/shared";
import { apiRequest } from "../../src/lib/api";

const { height: WINDOW_HEIGHT } = Dimensions.get("window");

export default function MobileReelsScreen() {
  const [reels, setReels] = useState<PostDTO[]>([]);

  useEffect(() => {
    void apiRequest<{ reels: PostDTO[] }>("/api/reels")
      .then((d) => setReels(d.reels))
      .catch(() => {});
  }, []);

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
              <View style={styles.railBtn}>
                <Ionicons name="heart-outline" size={28} color="#fff" />
                <Text style={styles.railCount}>{formatCompactCount(item.likesCount)}</Text>
              </View>
              <View style={styles.railBtn}>
                <Ionicons name="chatbubble-outline" size={26} color="#fff" />
                <Text style={styles.railCount}>{formatCompactCount(item.commentsCount)}</Text>
              </View>
              <Ionicons name="paper-plane-outline" size={26} color="#fff" />
            </View>
          </View>
        )}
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
