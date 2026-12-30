import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { firebaseAuth } from "@/lib/firebase";
import { getBook } from "@/lib/catalog";
import { useThemeContext } from "@/lib/theme-provider";

type OwnedBook = { id: string; title: string; hasPdf: boolean };

export default function ReaderScreen() {
  const router = useRouter();
  const { palette } = useThemeContext();
  const C = { bg: palette.background, paper: "#F5EEE2", ink: "#2B2523", mutedInk: "#766B65", gold: palette.primary, muted: palette.muted, border: palette.border };
  const styles = useMemo(() => createStyles(C), [palette]);
  const params = useLocalSearchParams<{ id: string }>();
  const bookId = Array.isArray(params.id) ? params.id[0] : params.id;
  const book = getBook(bookId);
  const [loading, setLoading] = useState(true);
  const [opening, setOpening] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [hasPdf, setHasPdf] = useState(false);
  const [message, setMessage] = useState("Verificando sua compra...");

  useEffect(() => {
    let active = true;
    const verify = async () => {
      const user = firebaseAuth.currentUser;
      if (!user) {
        if (active) { setMessage("Entre na sua conta para verificar sua biblioteca."); setLoading(false); }
        return;
      }
      try {
        const token = await user.getIdToken();
        const response = await fetch("/api/library/books", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        const data = await response.json() as { books?: OwnedBook[]; error?: string };
        if (!response.ok) throw new Error(data.error || "Não foi possível validar sua biblioteca.");
        const owned = (data.books || []).find((item) => item.id === bookId);
        if (!active) return;
        if (!owned) {
          setAuthorized(false);
          setMessage("Este e-book ainda não está liberado para sua conta. Acesse o catálogo e conclua a compra.");
        } else {
          setAuthorized(true);
          setHasPdf(Boolean(owned.hasPdf));
          setMessage(owned.hasPdf ? "Compra confirmada. Seu PDF privado está disponível." : "Sua compra foi confirmada, mas o PDF ainda não foi enviado pelo administrador.");
        }
      } catch (error) {
        if (active) setMessage(error instanceof Error ? error.message : "Falha ao validar o acesso.");
      } finally {
        if (active) setLoading(false);
      }
    };
    void verify();
    return () => { active = false; };
  }, [bookId]);

  const openProtectedPdf = useCallback(async () => {
    const user = firebaseAuth.currentUser;
    if (!user || !bookId) {
      router.push("/auth");
      return;
    }
    setOpening(true);
    setMessage("");
    try {
      const token = await user.getIdToken();
      const response = await fetch(`/api/library/pdf?bookId=${encodeURIComponent(bookId)}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({})) as { error?: string };
        throw new Error(data.error || "O servidor não autorizou o acesso ao PDF.");
      }
      const blob = await response.blob();
      if (Platform.OS !== "web" || typeof document === "undefined") {
        throw new Error("A abertura protegida do PDF está disponível pela versão web da Lumina.");
      }
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
      anchor.style.display = "none";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 120000);
      setMessage("PDF autorizado pelo servidor e aberto em uma nova aba.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível abrir o PDF.");
    } finally {
      setOpening(false);
    }
  }, [bookId, router]);

  if (!book) return <View style={styles.root}><Text style={styles.message}>Livro não encontrado.</Text></View>;

  return (
    <View style={styles.root}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.iconButton}>
          <MaterialIcons name="close" size={22} color={C.paper} />
        </Pressable>
        <View style={styles.topTitle}>
          <Text numberOfLines={1} style={styles.topBook}>{book.title}</Text>
          <Text style={styles.topProgress}>ACESSO PROTEGIDO</Text>
        </View>
      </View>
      <View style={styles.card}>
        <MaterialIcons name={authorized ? "lock-open" : "lock-outline"} size={38} color={C.gold} />
        <Text style={styles.heading}>{authorized ? "Acesso confirmado" : "Leitura protegida"}</Text>
        <Text style={styles.message}>{message}</Text>
        {loading ? <ActivityIndicator color={C.gold} /> : null}
        {!loading && authorized && hasPdf ? (
          <Pressable disabled={opening} onPress={() => void openProtectedPdf()} style={styles.button}>
            {opening ? <ActivityIndicator color={C.bg} /> : <MaterialIcons name="menu-book" size={19} color={C.bg} />}
            <Text style={styles.buttonText}>{opening ? "Abrindo PDF..." : "Abrir meu e-book"}</Text>
          </Pressable>
        ) : null}
        {!loading && !authorized ? (
          <Pressable onPress={() => router.push("/auth")} style={styles.button}>
            <Text style={styles.buttonText}>Entrar na minha conta</Text>
          </Pressable>
        ) : null}
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>Voltar à Lumina</Text>
        </Pressable>
      </View>
    </View>
  );
}

function createStyles(C: Record<string, string>) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: C.bg },
    topBar: { minHeight: 76, paddingHorizontal: 16, paddingTop: 20, flexDirection: "row", alignItems: "center", gap: 12, borderBottomWidth: 1, borderBottomColor: C.border },
    iconButton: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
    topTitle: { flex: 1 },
    topBook: { color: C.paper, fontFamily: "Georgia", fontSize: 17 },
    topProgress: { color: C.muted, fontSize: 9, marginTop: 4, letterSpacing: 1.2 },
    card: { margin: 20, marginTop: 34, padding: 26, borderRadius: 16, backgroundColor: C.bg, borderWidth: 1, borderColor: C.border, alignItems: "center", gap: 15 },
    heading: { color: C.paper, fontFamily: "Georgia", fontSize: 24, textAlign: "center" },
    message: { color: C.muted, fontSize: 13, lineHeight: 20, textAlign: "center" },
    button: { minHeight: 48, alignSelf: "stretch", borderRadius: 9, backgroundColor: C.gold, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 14, marginTop: 5 },
    buttonText: { color: C.bg, fontSize: 13, fontWeight: "700" },
    backButton: { padding: 10 },
    backText: { color: C.gold, fontSize: 12, fontWeight: "700" },
  });
}
