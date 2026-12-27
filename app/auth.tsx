import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithRedirect,
  getRedirectResult,
} from "firebase/auth";
import { ScreenContainer } from "@/components/screen-container";
import { firebaseAuth } from "@/lib/firebase";

const C = { bg: "#110F12", surface: "#1D181E", cream: "#F8F3EC", muted: "#A99E9A", gold: "#D6B273", border: "#3B3038" };

export default function AuthScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    getRedirectResult(firebaseAuth)
      .then((result) => {
        if (result?.user) router.replace("/");
      })
      .catch((error: { code?: string }) => {
        const messages: Record<string, string> = {
          "auth/unauthorized-domain": "Este domínio ainda não está autorizado no Firebase.",
          "auth/operation-not-allowed": "O login Google não está habilitado no Firebase Authentication.",
          "auth/account-exists-with-different-credential": "Este e-mail já está cadastrado por outro método de acesso.",
          "auth/network-request-failed": "Falha de conexão. Verifique a internet e tente novamente.",
        };
        setMessage(messages[error.code || ""] || `Falha no login Google (${error.code || "erro desconhecido"}).`);
        setBusy(false);
      });
  }, [router]);

  const handleEmail = async () => {
    setBusy(true); setMessage("");
    try {
      if (creating) await createUserWithEmailAndPassword(firebaseAuth, email.trim(), password);
      else await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
      router.replace("/");
    } catch (error) {
      const code = (error as { code?: string }).code;
      const messages: Record<string, string> = {
        "auth/invalid-email": "Informe um e-mail válido.",
        "auth/user-not-found": "Conta não encontrada. Confira o e-mail ou crie uma conta.",
        "auth/wrong-password": "Senha incorreta. Tente novamente.",
        "auth/invalid-credential": "E-mail ou senha incorretos.",
        "auth/email-already-in-use": "Este e-mail já possui uma conta.",
        "auth/weak-password": "A senha precisa ter pelo menos 6 caracteres.",
        "auth/too-many-requests": "Muitas tentativas. Aguarde um pouco e tente novamente.",
      };
      setMessage(messages[code || ""] || "Não foi possível concluir o acesso. Verifique os dados e tente novamente.");
    } finally { setBusy(false); }
  };

  const handleGoogle = async () => {
    setBusy(true); setMessage("");
    try {
      await signInWithRedirect(firebaseAuth, new GoogleAuthProvider());
    } catch (error) {
      const code = (error as { code?: string }).code;
      const messages: Record<string, string> = {
        "auth/unauthorized-domain": "Este domínio ainda não está autorizado no Firebase.",
        "auth/operation-not-allowed": "O login Google não está habilitado no Firebase Authentication.",
        "auth/network-request-failed": "Falha de conexão. Verifique a internet e tente novamente.",
      };
      setMessage(messages[code || ""] || `Falha no login Google (${code || "erro desconhecido"}).`);
      setBusy(false);
    }
  };

  const handleReset = async () => {
    if (!email.trim()) { setMessage("Digite seu e-mail para receber o link de recuperação."); return; }
    setBusy(true); setMessage("");
    try {
      await sendPasswordResetEmail(firebaseAuth, email.trim());
      setMessage("Se houver uma conta para esse e-mail, enviaremos as instruções de recuperação.");
    } catch {
      setMessage("Não foi possível solicitar a recuperação. Confira o e-mail e tente novamente.");
    } finally { setBusy(false); }
  };

  return <ScreenContainer edges={["top", "bottom"]} safeAreaClassName="bg-[#110F12]">
    <View style={styles.content}>
      <Pressable onPress={() => router.back()} style={styles.back}><MaterialIcons name="arrow-back" size={21} color={C.cream} /><Text style={styles.backText}>Voltar</Text></Pressable>
      <View style={styles.logo}><Text style={styles.logoMark}>L</Text></View>
      <Text style={styles.eyebrow}>SUA PRÓXIMA LEITURA</Text>
      <Text style={styles.title}>{creating ? "Crie sua conta." : "Entre na sua estante."}</Text>
      <Text style={styles.body}>Acesse seus livros e continue de onde parou.</Text>
      <Pressable disabled={busy} onPress={handleGoogle} style={({ pressed }) => [styles.googleButton, pressed && styles.pressed]}>
        <Text style={styles.googleG}>G</Text><Text style={styles.googleText}>Continuar com Google</Text>
      </Pressable>
      <View style={styles.separator}><View style={styles.line} /><Text style={styles.or}>ou use seu e-mail</Text><View style={styles.line} /></View>
      <Text style={styles.label}>E-MAIL</Text>
      <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="seu@email.com" placeholderTextColor={C.muted} style={styles.input} />
      <Text style={styles.label}>SENHA</Text>
      <TextInput value={password} onChangeText={setPassword} secureTextEntry autoComplete={creating ? "new-password" : "current-password"} placeholder="Sua senha" placeholderTextColor={C.muted} style={styles.input} />
      {!creating && <Pressable onPress={handleReset} disabled={busy} style={styles.reset}><Text style={styles.resetText}>Esqueci minha senha</Text></Pressable>}
      {message ? <Text style={styles.message}>{message}</Text> : null}
      <Pressable disabled={busy || !email.trim() || password.length < 6} onPress={handleEmail} style={({ pressed }) => [styles.goldButton, pressed && styles.pressed, (busy || !email.trim() || password.length < 6) && styles.disabled]}>
        {busy ? <ActivityIndicator color={C.bg} /> : <><Text style={styles.goldButtonText}>{creating ? "Criar conta" : "Entrar"}</Text><MaterialIcons name="arrow-forward" size={18} color={C.bg} /></>}
      </Pressable>
      <Pressable onPress={() => { setCreating(!creating); setMessage(""); }} style={styles.toggle}><Text style={styles.toggleText}>{creating ? "Já tem uma conta? Entrar" : "Não tem conta? Criar conta"}</Text></Pressable>
      <Text style={styles.terms}>Ao continuar, você concorda com os termos de uso e a política de privacidade da Lumina.</Text>
    </View>
  </ScreenContainer>;
}

const styles = StyleSheet.create({
  content: { flex: 1, paddingHorizontal: 24, paddingTop: 20 },
  back: { flexDirection: "row", alignItems: "center", gap: 7, marginBottom: 35 },
  backText: { color: C.muted, fontSize: 12 },
  logo: { width: 48, height: 48, borderWidth: 1, borderColor: C.gold, borderRadius: 24, alignItems: "center", justifyContent: "center", marginBottom: 20 },
  logoMark: { color: C.gold, fontFamily: "Georgia", fontSize: 27 },
  eyebrow: { color: C.gold, fontSize: 9, letterSpacing: 1.7, fontWeight: "700", marginBottom: 9 },
  title: { color: C.cream, fontFamily: "Georgia", fontSize: 33, lineHeight: 38, maxWidth: 300 },
  body: { color: C.muted, fontSize: 14, lineHeight: 21, marginTop: 13, maxWidth: 320 },
  googleButton: { height: 50, borderRadius: 10, backgroundColor: C.cream, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 10, marginTop: 25 },
  googleG: { color: "#4285F4", fontSize: 19, fontWeight: "700" },
  googleText: { color: C.bg, fontSize: 13, fontWeight: "700" },
  separator: { flexDirection: "row", alignItems: "center", gap: 12, marginVertical: 22 },
  line: { height: 1, backgroundColor: C.border, flex: 1 },
  or: { color: C.muted, fontSize: 11 },
  label: { color: C.muted, fontSize: 9, letterSpacing: 1.5, fontWeight: "700", marginBottom: 8, marginTop: 12 },
  input: { height: 50, borderWidth: 1, borderColor: C.border, borderRadius: 10, paddingHorizontal: 14, backgroundColor: C.surface, color: C.cream, fontSize: 14 },
  reset: { alignSelf: "flex-end", paddingVertical: 12 },
  resetText: { color: C.gold, fontSize: 12 },
  message: { color: C.gold, fontSize: 11, lineHeight: 17, marginTop: 10 },
  goldButton: { height: 50, backgroundColor: C.gold, borderRadius: 10, marginTop: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  goldButtonText: { color: C.bg, fontSize: 13, fontWeight: "700" },
  disabled: { opacity: 0.55 },
  toggle: { alignItems: "center", paddingVertical: 16 },
  toggleText: { color: C.cream, fontSize: 12 },
  terms: { color: "#70676A", fontSize: 10, lineHeight: 15, textAlign: "center", marginTop: 12, paddingHorizontal: 20 },
  pressed: { opacity: 0.72 },
});
