import React, { useEffect, useState } from "react";
import { FlatList, Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import type { PostDTO, ProfileDetail } from "@gramoss/shared";
import { apiRequest } from "../../src/lib/api";
import { useMobileAuth } from "../../src/lib/auth-context";

export default function MobileProfileScreen() {
  const router = useRouter();
  const { user, logout } = useMobileAuth();
  const [profile, setProfile] = useState<ProfileDetail | null>(null);
  const [posts, setPosts] = useState<PostDTO[]>([]);

  useEffect(() => {
    if (!user) return;
    void apiRequest<{ profile: ProfileDetail; posts: PostDTO[] }>(
      `/api/users/${encodeURIComponent(user.username)}`
    )
      .then((d) => {
        setProfile(d.profile);
        setPosts(d.posts);
      })
      .catch(() => {});
  }, [user]);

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

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.topBar}>
        <Text style={styles.topUsername}>{user.username}</Text>
        <TouchableOpacity onPress={logout}>
          <Text style={styles.logoutText}>Log out</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.headerRow}>
        <Image
          source={{
            uri:
              user.avatarUrl ||
              "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200",
          }}
          style={styles.avatar}
        />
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

      <FlatList
        data={posts}
        numColumns={3}
        keyExtractor={(item) => item.id}
        columnWrapperStyle={{ gap: 2 }}
        contentContainerStyle={{ gap: 2, paddingTop: 12 }}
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
  center: { alignItems: "center", justifyContent: "center", gap: 16 },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  topUsername: { color: "#fff", fontSize: 20, fontWeight: "700" },
  logoutText: { color: "#ED4956", fontWeight: "600", fontSize: 13 },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    gap: 24,
  },
  avatar: { width: 82, height: 82, borderRadius: 41 },
  statsRow: { flex: 1, flexDirection: "row", justifyContent: "space-around" },
  stat: { alignItems: "center" },
  statVal: { color: "#fff", fontWeight: "700", fontSize: 16 },
  statLabel: { color: "#A8A8A8", fontSize: 12 },
  bioSection: { paddingHorizontal: 16, paddingTop: 10 },
  displayName: { color: "#fff", fontWeight: "600", fontSize: 14 },
  bioText: { color: "#f5f5f5", fontSize: 13, marginTop: 2 },
  username: { color: "#fff", fontSize: 16, fontWeight: "600" },
  loginBtn: { backgroundColor: "#0095F6", paddingHorizontal: 24, paddingVertical: 10, borderRadius: 8 },
  loginBtnText: { color: "#fff", fontWeight: "600" },
  tile: { flex: 1 / 3, aspectRatio: 1, backgroundColor: "#121212" },
  tileImage: { width: "100%", height: "100%" },
});
