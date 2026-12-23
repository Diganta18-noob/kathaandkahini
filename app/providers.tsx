'use client';

import { Theme } from '@astryxdesign/core/theme';
import { epicNightTheme } from './theme/epic-night.js';

export function Providers({ children }: { children: React.ReactNode }) {
  return <Theme theme={epicNightTheme} mode="dark">{children}</Theme>;
}
