import { createThemeTransition } from 'react-native-theme-transition';
import { darkTheme, lightTheme } from './theme';

export const { ThemeTransitionProvider, useTheme: useThemeTransition } =
  createThemeTransition({
    themes: {
      light: {
        bg: lightTheme.bg,
        surface: lightTheme.surface,
        text: lightTheme.text,
      },
      dark: {
        bg: darkTheme.bg,
        surface: darkTheme.surface,
        text: darkTheme.text,
      },
    },
  });