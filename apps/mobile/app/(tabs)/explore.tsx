import React, { useEffect, useState } from "react";
import { FlatList, Image, StyleSheet, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import type { PostDTO } from "@gramoss/shared";
import { apiRequest } from "../../src/lib/api";

export default function MobileExploreScreen() {
  const [query, setQuery] = useState("");
  const [posts, setPosts] = useState<PostDTO[]>([]);

  useEffect(() => {
    void apiRequest<{ posts: PostDTO[] }>("/api/explore")
      .then((d) => setPosts(d.posts))
      .catch(() => {});
  }, []);

  const filtered = query.trim()
    ? posts.filter(
        (p) =>
          p.caption.toLowerCase().includes(query.toLowerCase()) ||
          p.author.username.toLowerCase().includes(query.toLowerCase())
      )
    : posts;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.searchWrap}>
        <Ionicons name="search" size={16} color="#A8A8A8" />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search"
          placeholderTextColor="#A8A8A8"
          style={styles.searchInput}
        />
      </View>

      <FlatList
        data={filtered}
        numColumns={3}
        keyExtractor={(item) => item.id}
        columnWrapperStyle={{ gap: 2 }}
        contentContainerStyle={{ gap: 2 }}
        renderItem={({ item }) => (
          <View style={styles.tile}>
            {item.media[0] ? (
              <Image source={{ uri: item.media[0].url }} style={styles.tileImage} />
            ) : null}
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  searchWrap: {
    margin: 10,
    paddingHorizontal: 12,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#262626",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  searchInput: { flex: 1, color: "#fff", fontSize: 14 },
  tile: { flex: 1 / 3, aspectRatio: 1, backgroundColor: "#121212" },
  tileImage: { width: "100%", height: "100%" },
});
