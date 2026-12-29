import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Alert, Linking } from "react-native";
import { useSiteContent } from "@/lib/site-content";
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { BookCover } from "@/components/book-cover";
import { ScreenContainer } from "@/components/screen-container";
import { categories, formatPrice, type Book } from "@/lib/catalog";
import { useLibrary } from "@/lib/library-context";
import { useThemeContext } from "@/lib/theme-provider";


export default function HomeScreen() {
  const router = useRouter();
  const { palette } = useThemeContext();
  const COLORS = { bg: palette.background, surface: palette.surface, surfaceAlt: palette.surface, cream: palette.foreground, muted: palette.muted, gold: palette.primary, border: palette.border, green: palette.primary };
  const styles = useMemo(() => createStyles(COLORS), [palette]);
  const { isOwned, progress } = useLibrary();
  const { books, content } = useSiteContent();
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Todos");
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);

  const filteredBooks = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return books.filter((book) => {
      const matchesCategory = selectedCategory === "Todos" || book.category === selectedCategory;
      const matchesQuery = !normalized || `${book.title} ${book.author} ${book.category}`.toLowerCase().includes(normalized);
      return matchesCategory && matchesQuery;
    });
  }, [books, query, selectedCategory]);

  const featured = books.find((book) => book.featured) ?? books[0];
  const continueBook = books.find((book) => isOwned(book.id) && (progress[book.id] ?? 0) > 0) ?? books[0];

  return (
    <ScreenContainer edges={["top"]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>{content.homepage.eyebrow || "SUA LIVRARIA DIGITAL"}</Text>
            <Text style={styles.wordmark}>lumina</Text>
          </View>
          <Pressable onPress={() => router.push("/auth")} style={({ pressed }) => [styles.profileButton, pressed && styles.pressed]}>
            <Text style={styles.profileLetter}>M</Text>
          </Pressable>
        </View>

        <View style={styles.searchBox}>
          <MaterialIcons name="search" size={20} color={COLORS.muted} />
          <TextInput value={query} onChangeText={setQuery} placeholder="Buscar por título ou autor" placeholderTextColor={COLORS.muted} style={styles.searchInput} />
          {query.length > 0 && <Pressable onPress={() => setQuery("")}><MaterialIcons name="close" size={18} color={COLORS.muted} /></Pressable>}
        </View>

        <View style={styles.hero}>
          <View style={styles.heroCopy}>
            <Text style={styles.heroKicker}>ACERVO DA VEZ</Text>
            <Text style={styles.heroTitle}>{content.homepage.title || "Uma boa leitura começa com a próxima página."}</Text>
            <Text style={styles.heroBody}>{content.homepage.description || "Descubra histórias para desacelerar, aprender e olhar o mundo de outro jeito."}</Text>
            <Pressable onPress={() => { setQuery(""); setSelectedCategory("Todos"); }} style={({ pressed }) => [styles.heroButton, pressed && styles.pressed]}>
              <Text style={styles.heroButtonText}>Explorar catálogo</Text>
              <MaterialIcons name="arrow-forward" size={17} color={COLORS.bg} />
            </Pressable>
          </View>
          <View style={styles.heroBook}>
            <BookCover book={featured} width={124} height={180} />
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <View><Text style={styles.sectionEyebrow}>RETOME DE ONDE PAROU</Text><Text style={styles.sectionTitle}>Sua leitura</Text></View>
          <Pressable onPress={() => router.push("/library")}><Text style={styles.linkText}>Ver biblioteca</Text></Pressable>
        </View>
        <Pressable onPress={() => isOwned(continueBook.id) ? router.push(`/reader/${continueBook.id}`) : setSelectedBook(continueBook)} style={({ pressed }) => [styles.continueCard, pressed && styles.pressed]}>
          <BookCover book={continueBook} width={76} height={108} />
          <View style={styles.continueCopy}>
            <Text style={styles.continueLabel}>{isOwned(continueBook.id) ? "CONTINUAR LENDO" : "SUGESTÃO PARA VOCÊ"}</Text>
            <Text numberOfLines={2} style={styles.continueTitle}>{continueBook.title}</Text>
            <Text style={styles.continueAuthor}>{continueBook.author}</Text>
            {isOwned(continueBook.id) && <View style={styles.progressLine}><View style={[styles.progressFill, { width: `${progress[continueBook.id] ?? 0}%` }]} /></View>}
            <Text style={styles.continueMeta}>{isOwned(continueBook.id) ? `${progress[continueBook.id] ?? 0}% concluído · retomar agora` : `${formatPrice(continueBook.price)} · edição digital`}</Text>
          </View>
          <MaterialIcons name={isOwned(continueBook.id) ? "play-arrow" : "chevron-right"} size={24} color={COLORS.gold} />
        </Pressable>

        <View style={[styles.sectionHeader, { marginTop: 30 }]}>
          <View><Text style={styles.sectionEyebrow}>CURADORIA LUMINA</Text><Text style={styles.sectionTitle}>Mais procurados</Text></View>
          <Text style={styles.countLabel}>{books.length} títulos</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.featuredRow}>
          {books.slice(0, 4).map((book) => (
            <Pressable key={book.id} onPress={() => setSelectedBook(book)} style={({ pressed }) => [styles.featuredItem, pressed && styles.pressed]}>
              <BookCover book={book} width={126} height={184} />
              <Text numberOfLines={1} style={styles.cardTitle}>{book.title}</Text>
              <Text style={styles.cardAuthor}>{book.author}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={[styles.sectionHeader, { marginTop: 32 }]}>
          <View><Text style={styles.sectionEyebrow}>ACERVO EDITORIAL</Text><Text style={styles.sectionTitle}>Explore por intenção</Text></View>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRow}>
          {categories.map((category) => <Pressable key={category} onPress={() => setSelectedCategory(category)} style={[styles.categoryPill, selectedCategory === category && styles.categoryPillActive]}><Text style={[styles.categoryText, selectedCategory === category && styles.categoryTextActive]}>{category}</Text></Pressable>)}
        </ScrollView>
        <View style={styles.catalogList}>
          {filteredBooks.map((book) => (
            <Pressable key={book.id} onPress={() => setSelectedBook(book)} style={({ pressed }) => [styles.catalogItem, pressed && styles.pressed]}>
              <BookCover book={book} width={66} height={94} />
              <View style={styles.catalogCopy}>
                <Text numberOfLines={1} style={styles.catalogTitle}>{book.title}</Text>
                <Text style={styles.catalogAuthor}>{book.author} · {book.pages} páginas</Text>
                <Text numberOfLines={2} style={styles.catalogDescription}>{book.description}</Text>
                <Text style={styles.catalogPrice}>{isOwned(book.id) ? "Na sua biblioteca" : formatPrice(book.price)}</Text>
              </View>
              <MaterialIcons name="chevron-right" size={21} color={COLORS.muted} />
            </Pressable>
          ))}
          {filteredBooks.length === 0 && <Text style={styles.emptyText}>Nenhum título encontrado. Tente outro termo.</Text>}
        </View>
      </ScrollView>

      <Modal visible={Boolean(selectedBook)} animationType="slide" transparent onRequestClose={() => setSelectedBook(null)}>
        {selectedBook && <View style={styles.modalBackdrop}><View style={styles.modalCard}>
          <Pressable onPress={() => setSelectedBook(null)} style={styles.closeButton}><MaterialIcons name="close" size={21} color={COLORS.cream} /></Pressable>
          <View style={styles.modalTop}><BookCover book={selectedBook} width={112} height={164} /><View style={styles.modalInfo}><Text style={styles.modalKicker}>{selectedBook.category.toUpperCase()}</Text><Text style={styles.modalTitle}>{selectedBook.title}</Text><Text style={styles.modalAuthor}>{selectedBook.author}</Text><Text style={styles.rating}>★ {selectedBook.rating} <Text style={styles.ratingMuted}>· {selectedBook.pages} páginas</Text></Text></View></View>
          <Text style={styles.modalDescription}>{selectedBook.description}</Text>
          <View style={styles.modalDivider} />
          {isOwned(selectedBook.id) ? <Pressable onPress={() => { setSelectedBook(null); router.push(`/reader/${selectedBook.id}`); }} style={styles.primaryButton}><MaterialIcons name="menu-book" size={19} color={COLORS.bg} /><Text style={styles.primaryButtonText}>Ler agora</Text></Pressable> : <Pressable onPress={async () => { const url = selectedBook.checkoutUrl?.trim(); if (!url || !/^https:\/\//i.test(url)) { Alert.alert("Link de pagamento não cadastrado", "Adicione o link Hotmart deste e-book no painel administrativo."); return; } try { await Linking.openURL(url); } catch { Alert.alert("Não foi possível abrir o checkout", "Confira o link de pagamento no painel administrativo."); } }} style={styles.primaryButton}><Text style={styles.primaryButtonText}>Comprar por {formatPrice(selectedBook.price)}</Text><MaterialIcons name="arrow-forward" size={18} color={COLORS.bg} /></Pressable>}
          {!isOwned(selectedBook.id) && <Text style={styles.secureNote}>{selectedBook.checkoutUrl ? "Pagamento seguro pela Hotmart" : "Link de pagamento ainda não cadastrado"}</Text>}
          {isOwned(selectedBook.id) && <Text style={styles.secureNote}>Disponível para leitura e download offline</Text>}
        </View></View>}
      </Modal>
    </ScreenContainer>
  );
}

function createStyles(COLORS: Record<string, string>) { return StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 22, paddingBottom: 38 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 22 },
  eyebrow: { color: COLORS.gold, fontSize: 9, fontWeight: "700", letterSpacing: 1.7, marginBottom: 4 },
  wordmark: { color: COLORS.cream, fontFamily: "Georgia", fontSize: 29, letterSpacing: -0.5 },
  profileButton: { backgroundColor: COLORS.gold, width: 39, height: 39, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  profileLetter: { color: COLORS.bg, fontSize: 15, fontWeight: "700" },
  searchBox: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border, borderRadius: 13, paddingHorizontal: 13, height: 47, marginBottom: 22 },
  searchInput: { flex: 1, color: COLORS.cream, fontSize: 14, paddingVertical: 0 },
  hero: { minHeight: 230, borderRadius: 18, backgroundColor: COLORS.surface, overflow: "hidden", flexDirection: "row", padding: 19, position: "relative", marginBottom: 28 },
  heroCopy: { flex: 1, zIndex: 1, paddingRight: 6 },
  heroKicker: { color: COLORS.gold, fontSize: 9, letterSpacing: 1.6, fontWeight: "700", marginBottom: 13 },
  heroTitle: { color: COLORS.cream, fontFamily: "Georgia", fontSize: 23, lineHeight: 27, maxWidth: 195 },
  heroBody: { color: COLORS.muted, fontSize: 12, lineHeight: 17, marginTop: 9, maxWidth: 185 },
  heroButton: { backgroundColor: COLORS.gold, alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 7, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, marginTop: 16 },
  heroButtonText: { color: COLORS.bg, fontWeight: "700", fontSize: 11 },
  heroBook: { justifyContent: "center", alignItems: "center", marginLeft: -2, marginRight: -2, transform: [{ rotate: "6deg" }] },
  sectionHeader: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 13 },
  sectionEyebrow: { color: COLORS.muted, fontSize: 9, letterSpacing: 1.4, fontWeight: "700", marginBottom: 4 },
  sectionTitle: { color: COLORS.cream, fontFamily: "Georgia", fontSize: 21 },
  linkText: { color: COLORS.gold, fontSize: 11, fontWeight: "700" },
  countLabel: { color: COLORS.muted, fontSize: 11 },
  continueCard: { backgroundColor: COLORS.surface, borderRadius: 15, borderWidth: 1, borderColor: COLORS.border, padding: 12, flexDirection: "row", alignItems: "center", gap: 12 },
  continueCopy: { flex: 1, gap: 4 },
  continueLabel: { color: COLORS.gold, fontSize: 9, letterSpacing: 1.1, fontWeight: "700" },
  continueTitle: { color: COLORS.cream, fontFamily: "Georgia", fontSize: 16, lineHeight: 19 },
  continueAuthor: { color: COLORS.muted, fontSize: 11 },
  continueMeta: { color: COLORS.muted, fontSize: 10 },
  progressLine: { height: 3, backgroundColor: COLORS.border, borderRadius: 3, overflow: "hidden", marginTop: 4, width: "92%" },
  progressFill: { height: 3, backgroundColor: COLORS.gold, borderRadius: 3 },
  featuredRow: { gap: 15, paddingRight: 20 },
  featuredItem: { width: 126 },
  cardTitle: { color: COLORS.cream, fontFamily: "Georgia", fontSize: 14, marginTop: 10 },
  cardAuthor: { color: COLORS.muted, fontSize: 10, marginTop: 3 },
  categoryRow: { gap: 8, paddingBottom: 15 },
  categoryPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: COLORS.border },
  categoryPillActive: { backgroundColor: COLORS.gold, borderColor: COLORS.gold },
  categoryText: { color: COLORS.muted, fontSize: 11 },
  categoryTextActive: { color: COLORS.bg, fontWeight: "700" },
  catalogList: { gap: 10 },
  catalogItem: { backgroundColor: COLORS.surface, borderRadius: 13, borderWidth: 1, borderColor: COLORS.border, padding: 10, flexDirection: "row", alignItems: "center", gap: 12 },
  catalogCopy: { flex: 1, gap: 3 },
  catalogTitle: { color: COLORS.cream, fontFamily: "Georgia", fontSize: 15 },
  catalogAuthor: { color: COLORS.muted, fontSize: 10 },
  catalogDescription: { color: COLORS.muted, fontSize: 11, lineHeight: 15 },
  catalogPrice: { color: COLORS.gold, fontSize: 11, fontWeight: "700", marginTop: 2 },
  emptyText: { color: COLORS.muted, textAlign: "center", paddingVertical: 30, fontSize: 13 },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(10, 8, 10, 0.82)", justifyContent: "flex-end" },
  modalCard: { backgroundColor: COLORS.surface, borderTopLeftRadius: 25, borderTopRightRadius: 25, padding: 22, paddingBottom: 30, borderWidth: 1, borderColor: COLORS.border },
  closeButton: { alignSelf: "flex-end", padding: 4, marginBottom: 4 },
  modalTop: { flexDirection: "row", gap: 18, alignItems: "center" },
  modalInfo: { flex: 1, gap: 7 },
  modalKicker: { color: COLORS.gold, fontSize: 9, letterSpacing: 1.3, fontWeight: "700" },
  modalTitle: { color: COLORS.cream, fontFamily: "Georgia", fontSize: 25, lineHeight: 29 },
  modalAuthor: { color: COLORS.muted, fontSize: 12 },
  rating: { color: COLORS.gold, fontSize: 12, marginTop: 4 },
  ratingMuted: { color: COLORS.muted },
  modalDescription: { color: COLORS.muted, fontSize: 14, lineHeight: 21, marginTop: 21 },
  modalDivider: { height: 1, backgroundColor: COLORS.border, marginVertical: 20 },
  primaryButton: { backgroundColor: COLORS.gold, minHeight: 48, borderRadius: 10, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  primaryButtonText: { color: COLORS.bg, fontSize: 13, fontWeight: "700" },
  secureNote: { color: COLORS.muted, fontSize: 10, textAlign: "center", marginTop: 12 },
  pressed: { opacity: 0.72 },
}); }
