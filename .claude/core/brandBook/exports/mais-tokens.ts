/**
 * MAIS+ Design System Tokens - TypeScript Declarations
 * Generated: 2026-03-04
 * DO NOT EDIT - regenerate with: node compile-tokens.js --format ts
 */

export interface MaisProductUiColors {
  'mais-navy': string;
  'mais-blue': string;
  'mais-cyan': string;
  'mais-sky': string;
  'mais-green': string;
  'mais-lime': string;
  'mais-ink': string;
  'mais-white': string;
}

export interface MaisShadows {
  'shadow-sm': string;
  'shadow-md': string;
  'shadow-lg': string;
  'shadow-xl': string;
  'shadow-focus': string;
  'shadow-success': string;
}

export interface MaisSpacing {
  'space-1': string;
  'space-2': string;
  'space-3': string;
  'space-4': string;
  'space-5': string;
  'space-6': string;
  'space-8': string;
  'space-10': string;
  'space-12': string;
  'space-16': string;
  'space-20': string;
  'space-24': string;
  'space-32': string;
}

export type MaisApprovedFont = 'Clash Display' | 'Satoshi' | 'Cormorant Garamond' | 'DM Sans';
export type MaisForbiddenFont = 'Inter' | 'Roboto' | 'Arial' | 'system-ui' | 'sans-serif' | '-apple-system' | 'BlinkMacSystemFont';

export interface MaisTokens {
  meta: { version: string; generated: string; description: string; };
  product_ui: { colors: MaisProductUiColors; shadows: MaisShadows; spacing: MaisSpacing; };
  marketing: { scales: Record<string, Record<string, string>>; semantic: Record<string, string>; modes: { light: Record<string, string>; dark: Record<string, string>; }; variants: Record<string, unknown>; };
  typography: { approved: Record<string, MaisApprovedFont>; forbidden: MaisForbiddenFont[]; };
}

declare const tokens: MaisTokens;
export default tokens;
