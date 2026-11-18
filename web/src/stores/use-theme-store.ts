import { create } from "zustand";

export type ThemeName = "light" | "dark";

type ThemeStore = {
    theme: ThemeName;
    setTheme: (theme: ThemeName) => void;
};

const VALID_THEMES: ThemeName[] = ["light", "dark"];

// 工作台每次打开都从浅色开始；本次会话内仍允许用户手动切换。
export const useThemeStore = create<ThemeStore>()((set) => ({
    theme: "light",
    setTheme: (next) => set((state) => (VALID_THEMES.includes(next) ? { theme: next } : state)),
}));
