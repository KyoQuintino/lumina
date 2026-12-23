import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import React from "react";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { THEME_OPTIONS, useThemeContext } from "@/lib/theme-provider";

export default function ProfileScreen() {
  const router = useRouter();
  const { theme, setTheme, palette } = useThemeContext();
  const C = { bg: palette.background, surface: palette.surface, cream: palette.foreground, muted: palette.muted, gold: palette.primary, border: palette.border };
  const styles = React.useMemo(() => createStyles(C), [palette]);
  const MenuRow = ({ icon, title, subtitle }: { icon: keyof typeof MaterialIcons.glyphMap; title: string; subtitle: string }) => <Pressable style={styles.menuRow}><MaterialIcons name={icon} size={21} color={C.muted} /><View style={{ flex: 1 }}><Text style={styles.menuTitle}>{title}</Text><Text style={styles.menuSubtitle}>{subtitle}</Text></View><MaterialIcons name="chevron-right" size={19} color={C.muted} /></Pressable>;
  return <ScreenContainer edges={["top"]}><ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
    <Text style={styles.eyebrow}>LUMINA</Text><Text style={styles.title}>Perfil</Text>
    <Pressable onPress={() => router.push("/auth")} style={({ pressed }) => [styles.accountCard, pressed && styles.pressed]}><View style={styles.avatar}><Text style={styles.avatarText}>M</Text></View><View style={{ flex: 1 }}><Text style={styles.accountTitle}>Entre para sincronizar sua biblioteca</Text><Text style={styles.accountBody}>Google ou código por SMS</Text></View><MaterialIcons name="chevron-right" size={22} color={C.gold} /></Pressable>
    <Text style={styles.sectionLabel}>APARÊNCIA</Text>
    <View style={styles.themeCard}>
      <Text style={styles.themeHeading}>Escolha seu tema</Text>
      <Text style={styles.themeHint}>A aparência escolhida fica salva neste dispositivo.</Text>
      {THEME_OPTIONS.map((option) => <Pressable key={option.id} accessibilityRole="button" accessibilityState={{ selected: theme === option.id }} onPress={() => setTheme(option.id)} style={[styles.themeOption, theme === option.id && styles.themeOptionSelected]}>
        <View style={[styles.swatch, { backgroundColor: option.swatch }]}><View style={[styles.swatchDot, { backgroundColor: option.colors.background }]} /></View>
        <View style={{ flex: 1 }}><Text style={styles.themeName}>{option.label}</Text><Text style={styles.themeDescription}>{option.description}</Text></View>
        {theme === option.id && <MaterialIcons name="check-circle" size={21} color={C.gold} />}
      </Pressable>)}
    </View>
    <Text style={styles.sectionLabel}>PARA LEITORES</Text>
    <View style={styles.menuCard}><MenuRow icon="download-for-offline" title="Downloads offline" subtitle="Gerencie seus e-books salvos" /><MenuRow icon="notifications-none" title="Preferências de leitura" subtitle="Fonte e progresso" /><MenuRow icon="help-outline" title="Ajuda e suporte" subtitle="Estamos aqui para ajudar" /></View>
    <Text style={styles.sectionLabel}>ÁREA DA EDITORA</Text>
    <Pressable onPress={() => router.push("/admin")} accessibilityRole="button" style={({ pressed }) => [styles.adminCard, pressed && styles.pressed]}><View style={styles.adminIcon}><MaterialIcons name="library-books" size={22} color={C.gold} /></View><View style={{ flex: 1 }}><Text style={styles.adminTitle}>Catálogo da editora</Text><Text style={styles.adminBody}>Cadastrar capas, detalhes e preços</Text></View><View style={styles.adminBadge}><Text style={styles.adminBadgeText}>ADMIN</Text></View></Pressable>
    <Text style={styles.version}>Lumina 1.0 · Livraria digital premium</Text>
  </ScrollView></ScreenContainer>;
}
function createStyles(C: Record<string, string>) { return StyleSheet.create({
 content:{paddingHorizontal:20,paddingTop:22,paddingBottom:42},eyebrow:{color:C.gold,fontSize:9,letterSpacing:1.6,fontWeight:"700",marginBottom:5},title:{color:C.cream,fontFamily:"Georgia",fontSize:30,marginBottom:24},
 accountCard:{flexDirection:"row",alignItems:"center",gap:12,backgroundColor:C.surface,borderWidth:1,borderColor:C.border,borderRadius:15,padding:14,marginBottom:27},avatar:{width:43,height:43,borderRadius:22,backgroundColor:C.gold,alignItems:"center",justifyContent:"center"},avatarText:{color:C.bg,fontWeight:"700",fontSize:16},accountTitle:{color:C.cream,fontSize:13,fontWeight:"700"},accountBody:{color:C.muted,fontSize:11,marginTop:4},
 sectionLabel:{color:C.muted,fontSize:9,letterSpacing:1.5,fontWeight:"700",marginBottom:10,marginTop:4},themeCard:{backgroundColor:C.surface,borderWidth:1,borderColor:C.border,borderRadius:15,padding:14,marginBottom:25},themeHeading:{color:C.cream,fontFamily:"Georgia",fontSize:18},themeHint:{color:C.muted,fontSize:10,marginTop:5,marginBottom:12},themeOption:{flexDirection:"row",alignItems:"center",gap:11,padding:10,borderRadius:11,borderWidth:1,borderColor:"transparent",marginTop:5},themeOptionSelected:{borderColor:C.gold,backgroundColor:C.surface},swatch:{width:34,height:34,borderRadius:17,backgroundColor:C.gold,alignItems:"center",justifyContent:"center"},swatchDot:{width:15,height:15,borderRadius:8,borderWidth:2,borderColor:"rgba(255,255,255,0.65)"},themeName:{color:C.cream,fontSize:13,fontWeight:"700"},themeDescription:{color:C.muted,fontSize:10,marginTop:3},
 menuCard:{backgroundColor:C.surface,borderWidth:1,borderColor:C.border,borderRadius:14,overflow:"hidden",marginBottom:27},menuRow:{minHeight:62,paddingHorizontal:14,flexDirection:"row",alignItems:"center",gap:12,borderBottomWidth:1,borderBottomColor:C.border},menuTitle:{color:C.cream,fontSize:13,fontWeight:"600"},menuSubtitle:{color:C.muted,fontSize:10,marginTop:3},
 adminCard:{flexDirection:"row",alignItems:"center",gap:12,backgroundColor:C.surface,borderWidth:1,borderColor:C.border,borderRadius:14,padding:14},adminIcon:{width:42,height:42,borderRadius:12,backgroundColor:C.surface,alignItems:"center",justifyContent:"center"},adminTitle:{color:C.cream,fontFamily:"Georgia",fontSize:16},adminBody:{color:C.muted,fontSize:10,marginTop:4},adminBadge:{borderWidth:1,borderColor:C.gold,borderRadius:5,paddingHorizontal:6,paddingVertical:4},adminBadgeText:{color:C.gold,fontSize:8,fontWeight:"700",letterSpacing:0.8},version:{color:C.muted,fontSize:10,textAlign:"center",marginTop:36},pressed:{opacity:0.72}
}); }
