import { ref } from 'vue'
import { useTheme } from 'vuetify'

export function useAppTheme() {
  const theme = useTheme()

  const isDark = ref(theme.global.current.value.dark)

  function apply(themeName) {
    theme.global.name.value = themeName
    isDark.value = themeName === 'dark'
    localStorage.setItem('theme', themeName)
  }

  function toggleTheme() {
    apply(isDark.value ? 'light' : 'dark')
  }

  function initTheme() {
    const saved = localStorage.getItem('theme')
    if (saved) {
      apply(saved)
    }
  }

  return {
    isDark,
    toggleTheme,
    initTheme,
  }
}
