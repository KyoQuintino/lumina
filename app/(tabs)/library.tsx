import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { ActivityIndicator, Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { firebaseAuth } from "@/lib/firebase";
import { ScreenContainer } from "@/components/screen-container";
import { useThemeContext } from "@/lib/theme-provider";

type OwnedBook = { id: string; title: string; author?: string; description?: string; coverUrl?: string; hasPdf: boolean; provider?: string; granted_at?: string };

export default function LibraryScreen() {
  const router = useRouter();
  const { palette } = useThemeContext();
  const C = { bg: palette.background, surface: palette.surface, text: palette.foreground, muted: palette.muted, gold: palette.primary, border: palette.border };
  const styles = useMemo(() => createStyles(C), [palette]);
  const [books, setBooks] = useState<OwnedBook[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  const loadLibrary = useCallback(async (user: typeof firebaseAuth.currentUser) => {
    if (!user) { setBooks([]); setLoading(false); return; }
    setLoading(true); setError("");
    try {
      const token = await user.getIdToken();
      const response = await fetch("/api/library/books", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      const result = await response.json() as { books?: OwnedBook[]; error?: string };
      if (!response.ok) throw new Error(result.error || "Não foi possível carregar sua biblioteca.");
      setBooks(Array.isArray(result.books) ? result.books : []);
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível carregar sua biblioteca."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => onAuthStateChanged(firebaseAuth, (user) => { void loadLibrary(user); }), [loadLibrary]);

  const openPdf = async (book: OwnedBook, download: boolean) => {
    if (!book.hasPdf) { setError("O PDF deste e-book ainda não foi enviado pelo administrador."); return; }
    const user = firebaseAuth.currentUser;
    if (!user) { router.push("/auth"); return; }
    setBusyId(book.id); setError("");
    try {
      const token = await user.getIdToken();
      const response = await fetch(`/api/library/pdf?bookId=${encodeURIComponent(book.id)}${download ? "&download=1" : ""}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      if (!response.ok) { const result = await response.json().catch(() => ({})) as { error?: string }; throw new Error(result.error || "Não foi possível abrir o PDF."); }
      const blob = await response.blob();
      if (Platform.OS === "web" && typeof document !== "undefined") {
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = `${book.title.replace(/[^a-zA-Z0-9 _-]/g, "").slice(0, 90) || "ebook"}.pdf`;
        if (!download) { anchor.target = "_blank"; anchor.rel = "noopener noreferrer"; }
        document.body.appendChild(anchor); anchor.click(); anchor.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 60000);
      } else {
        throw new Error("A leitura e o download estão disponíveis pela versão web da Lumina neste momento.");
      }
    } catch (e) { setError(e instanceof Error ? e.message : "Falha ao acessar o PDF."); }
    finally { setBusyId(""); }
  };

  return <ScreenContainer edges={["top"]}>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
      <View style={styles.header}><View><Text style={styles.eyebrow}>SEU ACERVO</Text><Text style={styles.title}>Biblioteca</Text></View><View style={styles.count}><Text style={styles.countNumber}>{books.length}</Text><Text style={styles.countLabel}>compras liberadas</Text></View></View>
      {loading ? <View style={styles.state}><ActivityIndicator color={C.gold}/><Text style={styles.muted}>Carregando suas compras...</Text></View> : error && books.length === 0 ? <View style={styles.empty}><MaterialIcons name="info-outline" size={30} color={C.gold}/><Text style={styles.emptyTitle}>Não foi possível carregar</Text><Text style={styles.muted}>{error}</Text><Pressable onPress={() => loadLibrary(firebaseAuth.currentUser)} style={styles.button}><Text style={styles.buttonText}>Tentar novamente</Text></Pressable></View> : books.length === 0 ? <View style={styles.empty}><MaterialIcons name="auto-stories" size={34} color={C.gold}/><Text style={styles.emptyTitle}>Sua estante está esperando.</Text><Text style={styles.muted}>Quando a compra for confirmada pela Hotmart ou Kiwify, o e-book aparecerá aqui automaticamente.</Text><Pressable onPress={() => router.push("/")} style={styles.button}><Text style={styles.buttonText}>Explorar catálogo</Text></Pressable></View> : <View style={styles.list}>{books.map((book) => <View key={book.id} style={styles.bookCard}>
        {book.coverUrl ? <Image source={{ uri: book.coverUrl }} style={styles.cover} resizeMode="cover"/> : <View style={[styles.cover, styles.coverFallback]}><MaterialIcons name="auto-stories" size={30} color={C.gold}/></View>}
        <View style={styles.bookInfo}><Text style={styles.bookTitle}>{book.title}</Text><Text style={styles.author}>{book.author || "Lumina"}</Text><Text style={styles.provider}>Compra confirmada · {book.provider === "hotmart" ? "Hotmart" : book.provider === "kiwify" ? "Kiwify" : "Lumina"}</Text>
          <View style={styles.actions}><Pressable disabled={busyId === book.id || !book.hasPdf} onPress={() => void openPdf(book, false)} style={[styles.action, !book.hasPdf && styles.disabled]}><MaterialIcons name="menu-book" size={16} color={C.bg}/><Text style={styles.actionText}>{busyId === book.id ? "Abrindo..." : "Ler"}</Text></Pressable><Pressable disabled={busyId === book.id || !book.hasPdf} onPress={() => void openPdf(book, true)} style={[styles.actionSecondary, !book.hasPdf && styles.disabled]}><MaterialIcons name="download" size={16} color={C.gold}/><Text style={styles.actionSecondaryText}>Baixar PDF</Text></Pressable></View>
        </View>
      </View>)}</View>}
      {error && books.length > 0 ? <Text style={styles.error}>{error}</Text> : null}
      <View style={styles.privacy}><MaterialIcons name="lock-outline" size={18} color={C.gold}/><Text style={styles.muted}>Seus arquivos são privados. O acesso é validado pela sua conta e pela confirmação da compra.</Text></View>
    </ScrollView>
  </ScreenContainer>;
}

function createStyles(C: Record<string, string>) { return StyleSheet.create({
  content:{paddingHorizontal:20,paddingTop:22,paddingBottom:42},header:{flexDirection:"row",justifyContent:"space-between",alignItems:"flex-end",marginBottom:22},eyebrow:{color:C.gold,fontSize:9,fontWeight:"700",letterSpacing:1.5,marginBottom:5},title:{color:C.text,fontFamily:"Georgia",fontSize:30},count:{alignItems:"flex-end"},countNumber:{color:C.gold,fontFamily:"Georgia",fontSize:24},countLabel:{color:C.muted,fontSize:10},list:{gap:14},bookCard:{flexDirection:"row",gap:14,backgroundColor:C.surface,borderWidth:1,borderColor:C.border,borderRadius:14,padding:12},cover:{width:88,height:124,borderRadius:7,backgroundColor:C.bg},coverFallback:{alignItems:"center",justifyContent:"center",borderWidth:1,borderColor:C.border},bookInfo:{flex:1,justifyContent:"center"},bookTitle:{color:C.text,fontFamily:"Georgia",fontSize:17},author:{color:C.muted,fontSize:11,marginTop:4},provider:{color:C.muted,fontSize:9,marginTop:7},actions:{flexDirection:"row",flexWrap:"wrap",gap:8,marginTop:13},action:{flexDirection:"row",alignItems:"center",gap:5,backgroundColor:C.gold,borderRadius:8,paddingHorizontal:11,paddingVertical:9},actionText:{color:C.bg,fontSize:10,fontWeight:"800"},actionSecondary:{flexDirection:"row",alignItems:"center",gap:5,borderWidth:1,borderColor:C.gold,borderRadius:8,paddingHorizontal:10,paddingVertical:8},actionSecondaryText:{color:C.gold,fontSize:10,fontWeight:"700"},disabled:{opacity:.4},empty:{alignItems:"center",backgroundColor:C.surface,borderRadius:16,borderWidth:1,borderColor:C.border,padding:26,gap:10},emptyTitle:{color:C.text,fontFamily:"Georgia",fontSize:20,textAlign:"center"},muted:{color:C.muted,fontSize:12,lineHeight:19,textAlign:"center"},button:{backgroundColor:C.gold,borderRadius:9,paddingHorizontal:17,paddingVertical:11,marginTop:7},buttonText:{color:C.bg,fontSize:12,fontWeight:"700"},state:{alignItems:"center",padding:35,gap:12},privacy:{flexDirection:"row",alignItems:"center",gap:10,backgroundColor:C.surface,borderRadius:12,borderWidth:1,borderColor:C.border,padding:13,marginTop:24},error:{color:"#E58A8A",fontSize:12,marginTop:14}
});}
