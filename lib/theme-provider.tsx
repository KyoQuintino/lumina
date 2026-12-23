import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Appearance, View } from "react-native";
import { colorScheme as nativewindColorScheme, vars } from "nativewind";

export type LuminaTheme = "classic" | "dark" | "light" | "sepia" | "ocean";
export const THEME_OPTIONS: { id: LuminaTheme; label: string; description: string; swatch: string; dark: boolean; colors: Record<string,string> }[] = [
  { id: "classic", label: "Clássico", description: "Vinho profundo e dourado", swatch: "#D6B273", dark: true, colors: { primary:"#D6B273", background:"#110F12", surface:"#1D181E", foreground:"#F8F3EC", muted:"#A99E9A", border:"#3B3038" } },
  { id: "dark", label: "Escuro", description: "Preto elegante e dourado", swatch: "#C9A96E", dark: true, colors: { primary:"#C9A96E", background:"#090A0D", surface:"#17191F", foreground:"#F5F5F2", muted:"#9A9DA7", border:"#30333D" } },
  { id: "light", label: "Claro", description: "Branco e minimalista", swatch: "#8C6A3F", dark: false, colors: { primary:"#8C6A3F", background:"#F7F5F0", surface:"#FFFFFF", foreground:"#29251F", muted:"#77716A", border:"#E4DED3" } },
  { id: "sepia", label: "Sépia", description: "Papel e tons acolhedores", swatch: "#A77B4F", dark: false, colors: { primary:"#A77B4F", background:"#F1E6D2", surface:"#FAF2E3", foreground:"#493829", muted:"#88745F", border:"#DCCBB1" } },
  { id: "ocean", label: "Oceano", description: "Azul profundo e serenidade", swatch: "#65B6C8", dark: true, colors: { primary:"#65B6C8", background:"#0D1B25", surface:"#162A37", foreground:"#EAF4F6", muted:"#9BB1BC", border:"#294553" } },
];
type ThemeContextValue = { theme: LuminaTheme; setTheme: (theme: LuminaTheme) => void; colorScheme: "light" | "dark"; setColorScheme: (scheme: "light" | "dark") => void; palette: Record<string,string> };
const ThemeContext = createContext<ThemeContextValue | null>(null);
const STORAGE_KEY = "lumina:selected-theme";
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<LuminaTheme>("classic");
  const selected = THEME_OPTIONS.find((item) => item.id === theme) ?? THEME_OPTIONS[0];
  const applyTheme = useCallback((id: LuminaTheme) => {
    const option = THEME_OPTIONS.find((item) => item.id === id) ?? THEME_OPTIONS[0];
    const scheme = option.dark ? "dark" : "light";
    nativewindColorScheme.set(scheme);
    Appearance.setColorScheme?.(scheme);
    if (typeof document !== "undefined") {
      const root = document.documentElement;
      root.dataset.theme = id;
      Object.entries(option.colors).forEach(([token, value]) => root.style.setProperty(`--color-${token}`, value));
      root.style.backgroundColor = option.colors.background;
      document.body.style.backgroundColor = option.colors.background;
    }
  }, []);
  const setTheme = useCallback((id: LuminaTheme) => {
    setThemeState(id);
    applyTheme(id);
    AsyncStorage.setItem(STORAGE_KEY, id).catch(() => undefined);
  }, [applyTheme]);
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY).then((saved) => {
      if (!active) return;
      const valid = THEME_OPTIONS.some((item) => item.id === saved);
      if (valid) setThemeState(saved as LuminaTheme);
    }).catch(() => undefined);
    return () => { active = false; };
  }, []);
  useEffect(() => { applyTheme(theme); }, [applyTheme, theme]);
  const themeVariables = useMemo(() => vars({
    "color-primary": selected.colors.primary,
    "color-background": selected.colors.background,
    "color-surface": selected.colors.surface,
    "color-foreground": selected.colors.foreground,
    "color-muted": selected.colors.muted,
    "color-border": selected.colors.border,
  }), [selected]);
  const colorScheme: "light" | "dark" = selected.dark ? "dark" : "light";
  const setColorScheme = useCallback((scheme: "light" | "dark") => setTheme(scheme === "dark" ? "dark" : "light"), [setTheme]);
  const value = useMemo(() => ({ theme, setTheme, colorScheme, setColorScheme, palette: selected.colors }), [theme, setTheme, colorScheme, setColorScheme, selected]);
  return <ThemeContext.Provider value={value}><View style={[{ flex: 1 }, themeVariables]}>{children}</View></ThemeContext.Provider>;
}
export function useThemeContext(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useThemeContext must be used within ThemeProvider");
  return context;
}
