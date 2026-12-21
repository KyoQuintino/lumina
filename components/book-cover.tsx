import { View, Text, StyleSheet, Image, type ViewStyle } from "react-native";

import type { Book } from "@/lib/catalog";

export function BookCover({ book, width = 112, height = 164, style }: { book: Book; width?: number; height?: number; style?: ViewStyle }) {
  return (
    <View style={[styles.cover, { width, height, backgroundColor: book.cover }, style]}>
      <Image source={book.image} resizeMode="cover" style={styles.absoluteFill} />
      <View style={styles.tint} />
      <View style={[styles.spine, { backgroundColor: book.accent }]} />
      <View style={styles.topRow}>
        <Text style={[styles.edition, { color: book.accent }]}>LUMINA</Text>
        <Text style={[styles.category, { color: book.accent }]}>{book.category}</Text>
      </View>
      <View style={styles.bottomMark}>
        <Text style={[styles.mark, { color: book.accent }]}>L</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cover: {
    borderRadius: 7,
    overflow: "hidden",
    paddingHorizontal: 10,
    paddingVertical: 10,
    position: "relative",
    justifyContent: "space-between",
    shadowColor: "#000",
    shadowOffset: { width: 4, height: 8 },
    shadowOpacity: 0.24,
    shadowRadius: 10,
    elevation: 6,
  },
  absoluteFill: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0 },
  tint: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, backgroundColor: "rgba(8, 5, 8, 0.16)" },
  spine: { position: "absolute", left: 0, top: 0, bottom: 0, width: 4, opacity: 0.9 },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 4 },
  edition: { fontSize: 8, letterSpacing: 1.5, fontWeight: "700" },
  category: { fontSize: 7, letterSpacing: 0.5, textTransform: "uppercase" },
  bottomMark: { width: 20, height: 20, borderWidth: 1, borderColor: "rgba(255,255,255,0.8)", borderRadius: 10, alignItems: "center", justifyContent: "center", alignSelf: "flex-end", backgroundColor: "rgba(17,15,18,0.34)" },
  mark: { fontFamily: "Georgia", fontSize: 13 },
});
