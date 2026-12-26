import { View, StyleSheet, Image, type ViewStyle } from "react-native";
import type { Book } from "@/lib/catalog";

export function BookCover({ book, width = 112, height = 164, style }: { book: Book; width?: number; height?: number; style?: ViewStyle }) {
  return (
    <View style={[styles.cover, { width, height, backgroundColor: book.cover }, style]}>
      <Image source={book.coverUrl ? { uri: book.coverUrl } : book.image} resizeMode="cover" style={styles.image} />
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { borderRadius: 7, overflow: "hidden", position: "relative", shadowColor: "#000", shadowOffset: { width: 4, height: 8 }, shadowOpacity: 0.24, shadowRadius: 10, elevation: 6 },
  image: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, width: "100%", height: "100%" },
});
