import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { upload } from "@vercel/blob/client";
import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "expo-router";
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { ScreenContainer } from "@/components/screen-container";
import { books as defaultBooks } from "@/lib/catalog";
import { useThemeContext } from "@/lib/theme-provider";
import { firebaseAuth } from "@/lib/firebase";
import { defaultHomepage, toEditableBooks, type SiteContent, type EditableBook } from "@/lib/site-content";

type AdminUser = { id: string; email: string; name: string | null; role: "admin" | "user" };
const categories = ["Desenvolvimento", "Espiritualidade", "Negócios", "Relacionamentos"];

export default function AdminScreen() {
  const router = useRouter();
  const { palette } = useThemeContext();
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [content, setContent] = useState<SiteContent>({ books: toEditableBooks(), homepage: defaultHomepage });
  const [selectedId, setSelectedId] = useState(defaultBooks[0]?.id ?? "");
  const [tab, setTab] = useState<"books" | "home">("books");
  const C = { bg: palette.background, surface: palette.surface, text: palette.foreground, muted: palette.muted, gold: palette.primary, border: palette.border };
  const styles = useMemo(() => createStyles(C), [palette]);
  const selected = content.books.find((book) => book.id === selectedId) ?? content.books[0];

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(firebaseAuth, async (firebaseUser) => {
      if (!firebaseUser) { setUser(null); setLoading(false); return; }
      try {
        const token = await firebaseUser.getIdToken();
        const response = await fetch("/api/auth/me", { headers: { Authorization: `Bearer ${token}` } });
        if (!response.ok) throw new Error("Não foi possível validar sua permissão.");
        const result = await response.json() as { user?: AdminUser };
        setUser(result.user || null);
        if (result.user?.role === "admin") {
          const saved = await fetch("/api/admin/content");
          if (saved.ok) {
            const data = await saved.json() as { content?: SiteContent | null };
            if (data.content && Array.isArray(data.content.books)) {
              const savedBooks = data.content.books;
              setContent({ books: savedBooks, homepage: { ...defaultHomepage, ...data.content.homepage } });
              setSelectedId(savedBooks[0]?.id ?? "");
            }
          }
        }
      } catch { setError("Não foi possível confirmar seu acesso. Atualize a página e tente novamente."); }
      finally { setLoading(false); }
    });
    return unsubscribe;
  }, []);

  const chooseCover = () => {
    if (typeof document === "undefined" || !selected) return;
    const picker = document.createElement("input");
    picker.type = "file";
    picker.accept = "image/jpeg,image/png,image/webp";
    picker.onchange = async () => {
      const file = picker.files?.[0];
      if (!file) return;
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { setError("Escolha uma imagem JPG, PNG ou WEBP."); return; }
      if (file.size > 4 * 1024 * 1024) { setError("A imagem deve ter até 4 MB."); return; }
      setUploadingCover(true); setError(""); setNotice("");
      try {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Não foi possível ler a imagem."));
          reader.onerror = () => reject(new Error("Não foi possível ler a imagem."));
          reader.readAsDataURL(file);
        });
        const token = await firebaseAuth.currentUser?.getIdToken();
        if (!token) throw new Error("Sua sessão expirou. Entre novamente.");
        const response = await fetch("/api/admin/upload-cover", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ fileName: file.name.replace(/\\.[^.]+$/, ""), contentType: file.type, data: dataUrl.split(",")[1] }),
        });
        const result = await response.json() as { url?: string; error?: string };
        if (!response.ok || !result.url) throw new Error(result.error || "Não foi possível enviar a capa.");
        updateBook({ coverUrl: result.url });
        setNotice("Capa enviada. Salve as alterações para atualizar o catálogo.");
      } catch (e) { setError(e instanceof Error ? e.message : "Falha ao enviar a capa."); }
      finally { setUploadingCover(false); }
    };
    picker.click();
  };
  const choosePdf = () => {
    if (typeof document === "undefined" || !selected) return;
    const picker = document.createElement("input");
    picker.type = "file";
    picker.accept = "application/pdf,.pdf";
    picker.onchange = async () => {
      const file = picker.files?.[0];
      if (!file) return;
      if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) { setError("Selecione um arquivo PDF."); return; }
      if (file.size > 10 * 1024 * 1024) { setError("O PDF deve ter até 10 MB."); return; }
      setUploadingPdf(true); setError(""); setNotice("");
      try {
        const token = await firebaseAuth.currentUser?.getIdToken();
        if (!token) throw new Error("Sua sessão expirou. Entre novamente.");
        const blob = await upload(`books/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "-")}`, file, {
          access: "private",
          handleUploadUrl: "/api/admin/upload-pdf",
          headers: { Authorization: `Bearer ${token}` },
        });
        updateBook({ pdfPathname: blob.pathname });
        setNotice("PDF enviado para armazenamento privado. Salve as alterações para vinculá-lo ao e-book.");
      } catch (e) { setError(e instanceof Error ? e.message : "Falha ao enviar o PDF."); }
      finally { setUploadingPdf(false); }
    };
    picker.click();
  };
  const updateBook = (patch: Partial<EditableBook>) => {
    if (!selected) return;
    setContent((current) => ({ ...current, books: current.books.map((book) => book.id === selected.id ? { ...book, ...patch } : book) }));
  };
  const save = async () => {
    const currentUser = firebaseAuth.currentUser;
    if (!currentUser) { setError("Sua sessão expirou. Entre novamente."); return; }
    setSaving(true); setError(""); setNotice("");
    try {
      const token = await currentUser.getIdToken();
      const response = await fetch("/api/admin/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(content),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Não foi possível salvar.");
      setNotice("Alterações salvas. O conteúdo já está guardado no banco de dados.");
    } catch (e) { setError(e instanceof Error ? e.message : "Falha ao salvar alterações."); }
    finally { setSaving(false); }
  };
  const addBook = () => {
    const id = `ebook-${Date.now()}`;
    const item: EditableBook = { id, title: "Novo e-book", author: "Edição Lumina", description: "Adicione a descrição deste e-book.", price: 29.9, category: "Desenvolvimento", coverUrl: "", checkoutUrl: "" };
    setContent((current) => ({ ...current, books: [...current.books, item] }));
    setSelectedId(id); setTab("books");
  };
  const removeBook = async () => {
    if (!selected || saving) return;
    const confirmed = typeof window !== "undefined"
      ? window.confirm(`Deseja excluir "${selected.title}" do catálogo?`)
      : await new Promise<boolean>((resolve) => Alert.alert("Excluir e-book", `Deseja excluir "${selected.title}" do catálogo?`, [
          { text: "Cancelar", style: "cancel", onPress: () => resolve(false) },
          { text: "Excluir", style: "destructive", onPress: () => resolve(true) },
        ]));
    if (!confirmed) return;
    const nextContent = { ...content, books: content.books.filter((book) => book.id !== selected.id) };
    const currentUser = firebaseAuth.currentUser;
    if (!currentUser) { setError("Sua sessão expirou. Entre novamente."); return; }
    setSaving(true); setError(""); setNotice("");
    try {
      const token = await currentUser.getIdToken();
      const response = await fetch("/api/admin/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(nextContent),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Não foi possível excluir o e-book.");
      setContent(nextContent);
      setSelectedId(nextContent.books[0]?.id ?? "");
      setNotice("E-book excluído do catálogo e alterações salvas.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha ao excluir o e-book.");
    } finally { setSaving(false); }
  };

  if (loading) return <ScreenContainer><View style={styles.center}><ActivityIndicator color={C.gold} /><Text style={styles.muted}>Verificando acesso administrativo…</Text></View></ScreenContainer>;
  if (!user || user.role !== "admin") return <ScreenContainer><View style={styles.page}><Pressable onPress={() => router.back()} style={styles.back}><MaterialIcons name="arrow-back" size={20} color={C.text} /><Text style={styles.body}>Voltar</Text></Pressable><View style={styles.lock}><MaterialIcons name="lock-outline" size={30} color={C.gold} /></View><Text style={styles.title}>Área restrita</Text><Text style={styles.muted}>{error || "Esta conta não possui permissão de administrador."}</Text><Pressable onPress={() => signOut(firebaseAuth)} style={styles.primary}><Text style={styles.primaryText}>Sair</Text></Pressable></View></ScreenContainer>;

  return <ScreenContainer edges={["top"]}><ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
    <Pressable onPress={() => router.back()} style={styles.back}><MaterialIcons name="arrow-back" size={20} color={C.text} /><Text style={styles.body}>Voltar</Text></Pressable>
    <Text style={styles.eyebrow}>LUMINA · EDITORA</Text><Text style={styles.title}>Painel administrativo</Text><Text style={styles.muted}>Acesso autorizado para {user.email}.</Text>
    <Pressable onPress={() => signOut(firebaseAuth)} style={styles.logout}><Text style={styles.logoutText}>Sair da conta</Text></Pressable>
    <View style={styles.stats}><View style={styles.stat}><Text style={styles.statValue}>{content.books.length}</Text><Text style={styles.statLabel}>E-books no catálogo</Text></View><View style={styles.stat}><Text style={styles.statValue}>{new Set(content.books.map((b) => b.category)).size}</Text><Text style={styles.statLabel}>Categorias</Text></View></View>
    <View style={styles.tabs}><Pressable onPress={() => setTab("books")} style={[styles.tab, tab === "books" && styles.tabActive]}><Text style={[styles.tabText, tab === "books" && styles.tabTextActive]}>E-books</Text></Pressable><Pressable onPress={() => setTab("home")} style={[styles.tab, tab === "home" && styles.tabActive]}><Text style={[styles.tabText, tab === "home" && styles.tabTextActive]}>Página inicial</Text></Pressable></View>
    {tab === "books" ? <>
      <View style={styles.sectionRow}><Text style={styles.section}>CATÁLOGO · ORDEM ALFABÉTICA</Text><Pressable onPress={addBook} style={styles.smallButton}><MaterialIcons name="add" size={17} color={C.bg}/><Text style={styles.smallButtonText}>Adicionar</Text></Pressable></View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.bookPicker}>{[...content.books].sort((a,b)=>a.title.localeCompare(b.title,"pt-BR")).map((book)=><Pressable key={book.id} onPress={()=>setSelectedId(book.id)} style={[styles.bookChip, selectedId===book.id && styles.bookChipActive]}><Text numberOfLines={1} style={[styles.bookChipText, selectedId===book.id && styles.bookChipTextActive]}>{book.title}</Text></Pressable>)}</ScrollView>
      {selected ? <View style={styles.editor}>
        <Text style={styles.section}>EDITAR E-BOOK</Text>
        <Field label="Título" value={selected.title} onChangeText={(title)=>updateBook({title})} C={C}/>
        <Field label="Autor / editora" value={selected.author} onChangeText={(author)=>updateBook({author})} C={C}/>
        <Field label="Descrição" value={selected.description} onChangeText={(description)=>updateBook({description})} multiline C={C}/>
        <Field label="Preço (R$)" value="29,90" onChangeText={()=>undefined} C={C}/>
        <Field label="Link de pagamento ou página oficial (HTTPS)" value={selected.checkoutUrl || ""} onChangeText={(checkoutUrl)=>updateBook({checkoutUrl})} C={C}/>
        <Text style={styles.hint}>Cole o link individual de pagamento ou a página oficial deste e-book. O botão Comprar abrirá esse endereço. Confira se o preço da oferta também está em R$ 29,90.</Text>
        <Text style={styles.fieldLabel}>CATEGORIA</Text>
        <View style={styles.categoryOptions}>{categories.map((category) => <Pressable key={category} onPress={() => updateBook({ category })} style={[styles.categoryChip, selected.category === category && styles.categoryChipActive]}><Text style={[styles.categoryText, selected.category === category && styles.categoryTextActive]}>{category}</Text></Pressable>)}</View>
        <Text style={styles.fieldLabel}>CAPA DO E-BOOK</Text>
        <Pressable onPress={chooseCover} disabled={uploadingCover} style={styles.smallButton}>
          {uploadingCover ? <ActivityIndicator color={C.bg} size="small"/> : <MaterialIcons name="file-upload" size={18} color={C.bg}/>}
          <Text style={styles.smallButtonText}>{uploadingCover ? "Enviando capa..." : "Enviar capa do dispositivo"}</Text>
        </Pressable>
        <Text style={styles.hint}>Selecione uma imagem JPG, PNG ou WEBP de até 4 MB. O arquivo será armazenado com segurança no espaço de capas da Lumina.</Text>
        <Field label="Ou informe a URL da capa (HTTPS)" value={selected.coverUrl || ""} onChangeText={(coverUrl)=>updateBook({coverUrl})} C={C}/>
        <View style={styles.coverPreview}>
          <Image source={selected.coverUrl ? { uri: selected.coverUrl } : (defaultBooks.find((book) => book.id === selected.id)?.image ?? undefined)} style={styles.coverImage} resizeMode="cover" />
          <Text style={styles.hint}>{selected.coverUrl ? "Prévia da nova capa informada." : "Capa atual do catálogo. Informe uma URL HTTPS para substituí-la."}</Text>
        </View>
        <Text style={styles.fieldLabel}>ARQUIVO PDF DO E-BOOK</Text>
        <Pressable onPress={choosePdf} disabled={uploadingPdf} style={styles.smallButton}>
          {uploadingPdf ? <ActivityIndicator color={C.bg} size="small"/> : <MaterialIcons name="picture-as-pdf" size={18} color={C.bg}/>}
          <Text style={styles.smallButtonText}>{uploadingPdf ? "Enviando PDF..." : selected.pdfPathname ? "Substituir PDF privado" : "Enviar PDF do dispositivo"}</Text>
        </Pressable>
        <Text style={styles.hint}>{selected.pdfPathname ? "PDF privado vinculado: " + selected.pdfPathname.split("/").pop() : "Envie um PDF de até 10 MB. O arquivo fica privado e não possui link público."}</Text>
        <Pressable onPress={removeBook} style={styles.removeButton}><MaterialIcons name="delete-outline" size={18} color="#E58A8A"/><Text style={styles.removeText}>Remover do catálogo</Text></Pressable>
      </View> : <Text style={styles.muted}>Nenhum e-book cadastrado.</Text>}
    </> : <View style={styles.editor}>
      <Text style={styles.section}>CONTEÚDO DA PÁGINA INICIAL</Text>
      <Field label="Texto pequeno (eyebrow)" value={content.homepage.eyebrow || ""} onChangeText={(eyebrow)=>setContent((c)=>({...c,homepage:{...c.homepage,eyebrow}}))} C={C}/>
      <Field label="Título principal" value={content.homepage.title || ""} onChangeText={(title)=>setContent((c)=>({...c,homepage:{...c.homepage,title}}))} C={C}/>
      <Field label="Descrição principal" value={content.homepage.description || ""} onChangeText={(description)=>setContent((c)=>({...c,homepage:{...c.homepage,description}}))} multiline C={C}/>
      <Text style={styles.hint}>Essas informações serão exibidas na página inicial após a atualização da integração do catálogo público.</Text>
    </View>}
    {error ? <Text style={styles.error}>{error}</Text> : null}{notice ? <Text style={styles.notice}>{notice}</Text> : null}
    <Pressable disabled={saving} onPress={save} style={[styles.saveButton, saving && {opacity:.65}]}>{saving ? <ActivityIndicator color={C.bg}/> : <><MaterialIcons name="save" size={18} color={C.bg}/><Text style={styles.saveText}>Salvar alterações</Text></>}</Pressable>
    <Text style={styles.hint}>As alterações são protegidas pela autenticação de administrador e salvas no banco de dados da Lumina.</Text>
  </ScrollView></ScreenContainer>;
}

function Field({label,value,onChangeText,multiline=false,keyboardType="default",C}:{label:string;value:string;onChangeText:(v:string)=>void;multiline?:boolean;keyboardType?:"default"|"decimal-pad";C:Record<string,string>}) {
  return <View style={{marginBottom:13}}><Text style={{color:C.muted,fontSize:10,fontWeight:"700",letterSpacing:1,marginBottom:7}}>{label.toUpperCase()}</Text><TextInput value={value} onChangeText={onChangeText} multiline={multiline} keyboardType={keyboardType} placeholderTextColor={C.muted} style={{color:C.text,backgroundColor:C.bg,borderWidth:1,borderColor:C.border,borderRadius:10,paddingHorizontal:12,paddingVertical:11,minHeight:46,textAlignVertical:multiline?"top":"center"}}/></View>;
}
function createStyles(C: Record<string, string>) {
  return StyleSheet.create({
    page: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 48 },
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
    stats: { flexDirection: "row", gap: 12, marginTop: 24, marginBottom: 22 },
    stat: { flex: 1, backgroundColor: C.surface, borderColor: C.border, borderWidth: 1, borderRadius: 14, padding: 16 },
    statValue: { color: C.gold, fontFamily: "Georgia", fontSize: 27 },
    statLabel: { color: C.muted, fontSize: 10, marginTop: 5 },
    tabs: { flexDirection: "row", gap: 8, marginBottom: 20 },
    tab: { flex: 1, paddingVertical: 12, borderRadius: 10, borderWidth: 1, borderColor: C.border, alignItems: "center" },
    tabActive: { backgroundColor: C.gold, borderColor: C.gold },
    tabText: { color: C.muted, fontWeight: "700", fontSize: 12 },
    tabTextActive: { color: C.bg },
    fieldLabel: { color: C.muted, fontSize: 10, fontWeight: "700", letterSpacing: 1, marginBottom: 8 },
    categoryOptions: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginBottom: 14 },
    categoryChip: { borderWidth: 1, borderColor: C.border, borderRadius: 18, paddingHorizontal: 11, paddingVertical: 8, backgroundColor: C.bg },
    categoryChipActive: { backgroundColor: C.gold, borderColor: C.gold },
    categoryText: { color: C.muted, fontSize: 10, fontWeight: "600" },
    categoryTextActive: { color: C.bg },
    coverPreview: { alignItems: "flex-start", marginTop: 2, marginBottom: 8 },
    coverImage: { width: 112, height: 156, borderRadius: 8, backgroundColor: C.bg, borderWidth: 1, borderColor: C.border },
    section: { color: C.muted, fontSize: 9, letterSpacing: 1.6, fontWeight: "700", marginBottom: 10 },
    sectionRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    smallButton: { flexDirection: "row", alignItems: "center", gap: 3, backgroundColor: C.gold, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8 },
    smallButtonText: { color: C.bg, fontWeight: "700", fontSize: 10 },
    bookPicker: { gap: 8, paddingBottom: 14 },
    bookChip: { maxWidth: 180, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 9, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface },
    bookChipActive: { backgroundColor: C.gold, borderColor: C.gold },
    bookChipText: { color: C.muted, fontSize: 11 },
    bookChipTextActive: { color: C.bg, fontWeight: "700" },
    editor: { backgroundColor: C.surface, borderColor: C.border, borderWidth: 1, borderRadius: 14, padding: 14, marginTop: 4 },
    hint: { color: C.muted, fontSize: 10, lineHeight: 16, marginTop: 8, marginBottom: 12 },
    removeButton: { flexDirection: "row", alignItems: "center", gap: 7, paddingVertical: 10, marginTop: 8 },
    removeText: { color: "#E58A8A", fontSize: 12, fontWeight: "700" },
    saveButton: { backgroundColor: C.gold, borderRadius: 11, minHeight: 50, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 18 },
    saveText: { color: C.bg, fontWeight: "800", fontSize: 13 },
    error: { color: "#E58A8A", fontSize: 12, marginTop: 14 },
    notice: { color: "#72C9A1", fontSize: 12, marginTop: 14 },
  });
}
