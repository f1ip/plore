import { create } from "zustand"

type Theme = "light" | "dark"

const KEY = "plore-theme"

function read(): Theme {
  try {
    return localStorage.getItem(KEY) === "dark" ? "dark" : "light"
  } catch {
    return "light"
  }
}

function apply(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark")
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#121214" : "#f8f6f0")
}

/** Light/dark preference, remembered per device. Same shape as next-themes' useTheme for the parts we use. */
export const useTheme = create<{ theme: Theme; resolvedTheme: Theme; setTheme: (t: Theme) => void }>()((set) => {
  const initial = read()
  apply(initial)
  return {
    theme: initial,
    resolvedTheme: initial,
    setTheme: (theme) => {
      apply(theme)
      try {
        localStorage.setItem(KEY, theme)
      } catch {
        /* storage unavailable: preference lasts for this session only */
      }
      set({ theme, resolvedTheme: theme })
    },
  }
})
