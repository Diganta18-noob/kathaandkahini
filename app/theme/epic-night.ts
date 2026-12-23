import { defineTheme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral/built';

export const epicNightTheme = defineTheme({
  name: 'epic-night',
  extends: neutralTheme,
  tokens: {
    '--color-background-body': '#17110e',
    '--color-background-surface': '#211813',
    '--color-background-card': '#211813',
    '--color-background-popover': '#211813',
    '--color-background-muted': '#2b2019',
    '--color-text-primary': '#faecd6',
    '--color-text-secondary': '#d0b9a4',
    '--color-text-accent': '#f1bd78',
    '--color-icon-primary': '#faecd6',
    '--color-icon-secondary': '#d0b9a4',
    '--color-icon-accent': '#f1bd78',
    '--color-accent': '#f1bd78',
    '--color-on-accent': '#17110e',
    '--color-border': '#faecd61a',
    '--color-border-emphasized': '#faecd633',
    '--color-neutral': '#faecd614',
    '--font-family-heading': "'Tiro Devanagari Hindi', Georgia, serif",
    '--font-family-body': "'Mukta', system-ui, sans-serif",
    '--text-heading-1-weight': '400',
    '--text-heading-2-weight': '400',
    '--text-heading-3-weight': '400',
    '--radius-element': '8px',
    '--radius-container': '12px',
    '--radius-page': '16px',
  },
});
