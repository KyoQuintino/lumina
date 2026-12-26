import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { ScreenContainer } from "@/components/screen-container";
import { books } from "@/lib/catalog";
import { useThemeContext } from "@/lib/theme-provider";
import { firebaseAuth } from "@/lib/firebase";

type AdminUser = { id: string; email: string; name: string | null; role: "admin" | "user" };

export default function AdminScreen() {
  const router = useRouter();
  const { palette } = useThemeContext();
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const C = { bg: palette.background, surface: palette.surface, text: palette.foreground, muted: palette.muted, gold: palette.primary, border: palette.border };
  const styles = useMemo(() => createStyles(C), [palette]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(firebaseAuth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null); setLoading(false); return;
      }
      try {
        const token = await firebaseUser.getIdToken();
        const response = await fetch("/api/auth/me", { headers: { Authorization: `Bearer ${token}` } });
        if (!response.ok) throw new Error("Não foi possível validar sua permissão.");
        const result = await response.json() as { user?: AdminUser };
        setUser(result.user || null);
        setError("");
      } catch {
        setUser(null);
        setError("Não foi possível confirmar seu acesso. Tente novamente.");
      } finally { setLoading(false); }
    });
    return unsubscribe;
  }, []);

  const isAdmin = user?.role === "admin";
  const sortedBooks = [...books].sort((a, b) => a.title.localeCompare(b.title, "pt-BR"));

  if (loading) return <ScreenContainer><View style={styles.center}><ActivityIndicator color={C.gold} /><Text style={styles.muted}>Verificando acesso administrativo…</Text></View></ScreenContainer>;

  if (!user || !isAdmin) return <ScreenContainer><View style={styles.page}>
    <Pressable onPress={() => router.back()} style={styles.back}><MaterialIcons name="arrow-back" size={20} color={C.text} /><Text style={styles.body}>Voltar</Text></Pressable>
    <View style={styles.lock}><MaterialIcons name="lock-outline" size={30} color={C.gold} /></View>
    <Text style={styles.title}>Área restrita</Text>
    <Text style={styles.muted}>{error || (user ? "Esta conta não possui permissão de administrador." : "Entre com uma conta autorizada para acessar o painel da editora.")}</Text>
    {user ? <Pressable onPress={() => signOut(firebaseAuth)} style={styles.primary}><Text style={styles.primaryText}>Sair</Text></Pressable> : <Pressable onPress={() => router.push("/auth")} style={styles.primary}><Text style={styles.primaryText}>Entrar na conta</Text></Pressable>}
  </View></ScreenContainer>;

  return <ScreenContainer edges={["top"]}><ScrollView contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
    <Pressable onPress={() => router.back()} style={styles.back}><MaterialIcons name="arrow-back" size={20} color={C.text} /><Text style={styles.body}>Voltar</Text></Pressable>
    <Text style={styles.eyebrow}>LUMINA · EDITORA</Text>
    <Text style={styles.title}>Painel administrativo</Text>
    <Text style={styles.muted}>Acesso autorizado para {user.email}.</Text>
    <Pressable onPress={() => signOut(firebaseAuth)} style={styles.logout}><Text style={styles.logoutText}>Sair da conta</Text></Pressable>
    <View style={styles.stats}>
      <View style={styles.stat}><Text style={styles.statValue}>{books.length}</Text><Text style={styles.statLabel}>E-books no catálogo</Text></View>
      <View style={styles.stat}><Text style={styles.statValue}>{new Set(books.map((book) => book.category)).size}</Text><Text style={styles.statLabel}>Categorias</Text></View>
    </View>
    <Text style={styles.section}>CATÁLOGO ATUAL</Text>
    <Text style={styles.note}>O catálogo continua preservado. A edição e a gravação de alterações ainda dependem da implantação do armazenamento administrativo.</Text>
    {sortedBooks.map((book) => <View key={book.id} style={styles.bookRow}>
      <View style={styles.bookIcon}><MaterialIcons name="menu-book" size={19} color={C.gold} /></View>
      <View style={{ flex: 1 }}><Text style={styles.bookTitle}>{book.title}</Text><Text style={styles.bookMeta}>{book.category} · {book.author}</Text></View>
      <Text style={styles.price}>R$ {book.price.toFixed(2).replace(".", ",")}</Text>
    </View>)}
  </ScrollView></ScreenContainer>;
}

function createStyles(C: Record<string, string>) {
  return StyleSheet.create({
    page: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 44 },
    center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
    back: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 10, marginBottom: 18 },
    eyebrow: { color: C.gold, fontSize: 10, letterSpacing: 1.8, fontWeight: "700", marginBottom: 8 },
    title: { color: C.text, fontFamily: "Georgia", fontSize: 29, marginBottom: 8 },
    body: { color: C.text, fontSize: 13 },
    muted: { color: C.muted, fontSize: 12, lineHeight: 19 },
    lock: { width: 62, height: 62, borderRadius: 18, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, alignItems: "center", justifyContent: "center", marginTop: 60, marginBottom: 18 },
    primary: { marginTop: 22, backgroundColor: C.gold, borderRadius: 12, paddingVertical: 14, alignItems: "center" },
    primaryText: { color: C.bg, fontWeight: "700", fontSize: 13 },
    logout: { alignSelf: "flex-start", marginTop: 12, paddingVertical: 8 },
    logoutText: { color: C.gold, fontSize: 12, fontWeight: "700" },
    stats: { flexDirection: "row", gap: 12, marginTop: 24, marginBottom: 30 },
    stat: { flex: 1, backgroundColor: C.surface, borderColor: C.border, borderWidth: 1, borderRadius: 14, padding: 16 },
    statValue: { color: C.gold, fontFamily: "Georgia", fontSize: 27 },
    statLabel: { color: C.muted, fontSize: 10, marginTop: 5 },
    section: { color: C.muted, fontSize: 9, letterSpacing: 1.6, fontWeight: "700", marginBottom: 10 },
    note: { color: C.muted, fontSize: 11, lineHeight: 17, backgroundColor: C.surface, borderRadius: 10, padding: 12, marginBottom: 14 },
    bookRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.border },
    bookIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: C.surface, alignItems: "center", justifyContent: "center" },
    bookTitle: { color: C.text, fontSize: 12, fontWeight: "700" },
    bookMeta: { color: C.muted, fontSize: 10, marginTop: 4 },
    price: { color: C.gold, fontSize: 11, fontWeight: "700" },
  });
}
