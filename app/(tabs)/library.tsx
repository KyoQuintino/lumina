import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import React from "react";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { BookCover } from "@/components/book-cover";
import { ScreenContainer } from "@/components/screen-container";
import { books } from "@/lib/catalog";
import { useLibrary } from "@/lib/library-context";
import { useThemeContext } from "@/lib/theme-provider";


export default function LibraryScreen() {
  const router = useRouter();
  const { palette } = useThemeContext();
  const C = { bg: palette.background, surface: palette.surface, cream: palette.foreground, muted: palette.muted, gold: palette.primary, border: palette.border, green: palette.primary };
  const styles = React.useMemo(() => createStyles(C), [palette]);
  const { ownedIds, progress } = useLibrary();
  const ownedBooks = books.filter((book) => ownedIds.includes(book.id));
  const current = ownedBooks.find((book) => (progress[book.id] ?? 0) > 0) ?? ownedBooks[0];

  return (
    <ScreenContainer edges={["top"]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.header}><View><Text style={styles.eyebrow}>SEU ACERVO</Text><Text style={styles.title}>Biblioteca</Text></View><View style={styles.count}><Text style={styles.countNumber}>{ownedBooks.length}</Text><Text style={styles.countLabel}>livros</Text></View></View>
        {current ? <Pressable onPress={() => router.push(`/reader/${current.id}`)} style={({ pressed }) => [styles.resumeCard, pressed && styles.pressed]}><BookCover book={current} width={84} height={119} /><View style={styles.resumeCopy}><Text style={styles.resumeKicker}>CONTINUAR LENDO</Text><Text style={styles.resumeTitle}>{current.title}</Text><Text style={styles.resumeAuthor}>{current.author}</Text><View style={styles.progressRow}><View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${progress[current.id] ?? 0}%` }]} /></View><Text style={styles.progressText}>{progress[current.id] ?? 0}%</Text></View><Text style={styles.resumeAction}>Abrir leitor <MaterialIcons name="arrow-forward" size={14} color={C.gold} /></Text></View></Pressable> : <View style={styles.emptyCard}><MaterialIcons name="auto-stories" size={32} color={C.gold} /><Text style={styles.emptyTitle}>Sua estante está esperando.</Text><Text style={styles.emptyBody}>Explore o catálogo e escolha uma leitura para começar.</Text><Pressable onPress={() => router.push("/")} style={styles.goldButton}><Text style={styles.goldButtonText}>Explorar catálogo</Text></Pressable></View>}
        <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Todos os livros</Text><Text style={styles.sectionHint}>Leitura e download</Text></View>
        <View style={styles.grid}>{ownedBooks.map((book) => { const percent = progress[book.id] ?? 0; return <Pressable key={book.id} onPress={() => router.push(`/reader/${book.id}`)} style={({ pressed }) => [styles.gridItem, pressed && styles.pressed]}><BookCover book={book} width={118} height={170} /><Text numberOfLines={1} style={styles.bookTitle}>{book.title}</Text><Text style={styles.bookMeta}>{percent > 0 ? `${percent}% lido` : "Ainda não iniciado"}</Text><View style={styles.miniTrack}><View style={[styles.miniFill, { width: `${percent}%` }]} /></View></Pressable>; })}</View>
        <View style={styles.downloadHint}><MaterialIcons name="download-for-offline" size={20} color={C.green} /><View style={{ flex: 1 }}><Text style={styles.downloadTitle}>Leia offline quando quiser</Text><Text style={styles.downloadBody}>Seus e-books comprados ficam disponíveis para download seguro.</Text></View><MaterialIcons name="chevron-right" size={20} color={C.muted} /></View>
      </ScrollView>
    </ScreenContainer>
  );
}

function createStyles(C: Record<string, string>) { return StyleSheet.create({ content: { paddingHorizontal: 20, paddingTop: 22, paddingBottom: 42 }, header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 22 }, eyebrow: { color: C.gold, fontSize: 9, fontWeight: "700", letterSpacing: 1.5, marginBottom: 5 }, title: { color: C.cream, fontFamily: "Georgia", fontSize: 30 }, count: { alignItems: "flex-end" }, countNumber: { color: C.gold, fontFamily: "Georgia", fontSize: 24 }, countLabel: { color: C.muted, fontSize: 10 }, resumeCard: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 16, padding: 13, marginBottom: 30 }, resumeCopy: { flex: 1, gap: 5 }, resumeKicker: { color: C.gold, fontSize: 9, fontWeight: "700", letterSpacing: 1.2 }, resumeTitle: { color: C.cream, fontFamily: "Georgia", fontSize: 18 }, resumeAuthor: { color: C.muted, fontSize: 11 }, progressRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 5 }, progressTrack: { flex: 1, height: 4, borderRadius: 3, backgroundColor: C.border, overflow: "hidden" }, progressFill: { height: 4, backgroundColor: C.gold }, progressText: { color: C.gold, fontSize: 10, fontWeight: "700" }, resumeAction: { color: C.gold, fontSize: 11, fontWeight: "700", marginTop: 3 }, sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginBottom: 15 }, sectionTitle: { color: C.cream, fontFamily: "Georgia", fontSize: 21 }, sectionHint: { color: C.muted, fontSize: 10 }, grid: { flexDirection: "row", flexWrap: "wrap", columnGap: 16, rowGap: 25 }, gridItem: { width: 118 }, bookTitle: { color: C.cream, fontFamily: "Georgia", fontSize: 14, marginTop: 9 }, bookMeta: { color: C.muted, fontSize: 10, marginTop: 3 }, miniTrack: { width: "100%", height: 3, backgroundColor: "#453943", borderRadius: 3, marginTop: 7, overflow: "hidden" }, miniFill: { height: 3, backgroundColor: C.gold }, emptyCard: { alignItems: "center", backgroundColor: C.surface, borderRadius: 16, borderWidth: 1, borderColor: C.border, padding: 28, gap: 8, marginBottom: 30 }, emptyTitle: { color: C.cream, fontFamily: "Georgia", fontSize: 20, textAlign: "center" }, emptyBody: { color: C.muted, fontSize: 13, lineHeight: 19, textAlign: "center", maxWidth: 260 }, goldButton: { backgroundColor: C.gold, borderRadius: 9, paddingHorizontal: 17, paddingVertical: 11, marginTop: 7 }, goldButtonText: { color: C.bg, fontSize: 12, fontWeight: "700" }, downloadHint: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: C.surface, borderRadius: 12, borderWidth: 1, borderColor: C.border, padding: 13, marginTop: 30 }, downloadTitle: { color: C.cream, fontSize: 12, fontWeight: "700" }, downloadBody: { color: C.muted, fontSize: 10, marginTop: 3 }, pressed: { opacity: 0.72 } }); }
