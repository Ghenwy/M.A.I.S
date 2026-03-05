/**
 * MAIS+ Design System Tokens - JS Export
 * Generated: 2026-03-04
 * DO NOT EDIT - regenerate with: node compile-tokens.js --format js
 */
const tokens = {
  "meta": {
    "version": "1.0.0",
    "generated": "2026-03-04",
    "description": "MAIS+ Design System Tokens - Source of Truth",
    "brandbook": ".claude/core/brandBook/MAIS-brandbook.md"
  },
  "product_ui": {
    "colors": {
      "mais-navy": "#0B0B45",
      "mais-blue": "#1E90FF",
      "mais-cyan": "#00BFFF",
      "mais-sky": "#87CEEB",
      "mais-green": "#32CD32",
      "mais-lime": "#7FFF00",
      "mais-ink": "#333333",
      "mais-white": "#FFFFFF"
    },
    "backgrounds": {
      "dark": {
        "base": [
          "#0A0D1A",
          "#0B0B45",
          "#070810"
        ],
        "bg-elevated": "#15155C",
        "bg-elevated-soft": "#1B1B6B"
      },
      "light": {
        "base": [
          "#F7FBFF",
          "#FFFFFF"
        ],
        "bg-elevated": "#FFFFFF",
        "bg-elevated-soft": "#E6F3FA"
      }
    },
    "shadows": {
      "shadow-sm": "0 1px 2px rgba(11,11,69,0.08)",
      "shadow-md": "0 4px 6px rgba(11,11,69,0.10), 0 2px 4px rgba(11,11,69,0.06)",
      "shadow-lg": "0 10px 15px rgba(11,11,69,0.10), 0 4px 6px rgba(11,11,69,0.05)",
      "shadow-xl": "0 20px 25px rgba(11,11,69,0.10), 0 10px 10px rgba(11,11,69,0.04)",
      "shadow-focus": "0 0 0 3px rgba(30,144,255,0.40)",
      "shadow-success": "0 0 0 3px rgba(50,205,50,0.35)"
    },
    "spacing": {
      "space-1": "0.25rem",
      "space-2": "0.5rem",
      "space-3": "0.75rem",
      "space-4": "1rem",
      "space-5": "1.25rem",
      "space-6": "1.5rem",
      "space-8": "2rem",
      "space-10": "2.5rem",
      "space-12": "3rem",
      "space-16": "4rem",
      "space-20": "5rem",
      "space-24": "6rem",
      "space-32": "8rem"
    }
  },
  "marketing": {
    "scales": {
      "primary": {
        "50": "#F4FBEE",
        "100": "#E8F5E0",
        "200": "#D3EBC3",
        "300": "#B7DFA1",
        "400": "#8FD066",
        "500": "#6DBE45",
        "600": "#5DA539",
        "700": "#4E9D2D",
        "800": "#3E7D24",
        "900": "#2D5D1A"
      },
      "secondary": {
        "50": "#F1F8FE",
        "100": "#E6F3FA",
        "200": "#CCE7F6",
        "300": "#9FD2EC",
        "400": "#3B95D9",
        "500": "#0E76BC",
        "600": "#0B679F",
        "700": "#085A8F",
        "800": "#074A74",
        "900": "#053A5B"
      },
      "neutral": {
        "0": "#FFFFFF",
        "50": "#FAFAFA",
        "100": "#F5F5F5",
        "200": "#E8E8E8",
        "300": "#D6D6D6",
        "400": "#BDBDBD",
        "500": "#9E9E9E",
        "600": "#757575",
        "700": "#616161",
        "800": "#424242",
        "900": "#212121",
        "950": "#121212"
      }
    },
    "semantic": {
      "mkt-cta": "#6DBE45",
      "mkt-cta-hover": "#5DA539",
      "mkt-link": "#0E76BC",
      "mkt-link-hover": "#085A8F",
      "mkt-info-soft": "#E6F3FA",
      "mkt-success-soft": "#E8F5E0"
    },
    "modes": {
      "light": {
        "mkt-bg": "#FFFFFF",
        "mkt-bg-alt": "#FAFAFA",
        "mkt-surface": "#FFFFFF",
        "mkt-surface-soft": "#F5F5F5",
        "mkt-border": "#E8E8E8",
        "mkt-text-main": "#212121",
        "mkt-text-soft": "#424242",
        "mkt-text-mute": "#757575",
        "mkt-cta": "#6DBE45",
        "mkt-link": "#0E76BC"
      },
      "dark": {
        "mkt-bg": "#121212",
        "mkt-bg-alt": "#1B1B1B",
        "mkt-surface": "#212121",
        "mkt-surface-soft": "#2A2A2A",
        "mkt-border": "#424242",
        "mkt-text-main": "#FAFAFA",
        "mkt-text-soft": "#E8E8E8",
        "mkt-text-mute": "#BDBDBD",
        "mkt-cta": "#8FD066",
        "mkt-link": "#3B95D9"
      }
    },
    "variants": {
      "general": {
        "ratio": "80 neutral / 15 green / 5 blue",
        "overrides": {}
      },
      "developers": {
        "ratio": "60 neutral / 10 green / 20 blue / 10 orange",
        "colors": {
          "orange-50": "#FFF4E8",
          "orange-100": "#FEE7CF",
          "orange-300": "#F7B267",
          "orange-400": "#F59E42",
          "orange-500": "#F28C28",
          "orange-600": "#D97706",
          "orange-700": "#B45309"
        },
        "light": {
          "mkt-cta": "#F28C28",
          "mkt-cta-hover": "#D97706",
          "accent-wash": "rgba(242,140,40,0.14)"
        },
        "dark": {
          "mkt-cta": "#F59E42",
          "mkt-cta-hover": "#F28C28",
          "accent-wash": "rgba(242,140,40,0.20)"
        }
      },
      "systems": {
        "ratio": "75 neutral / 5 green / 20 blue",
        "light": {
          "mkt-cta": "#0E76BC",
          "mkt-cta-hover": "#0B679F",
          "mkt-link": "#085A8F",
          "mkt-surface-soft": "#E6F3FA"
        },
        "dark": {
          "mkt-cta": "#3B95D9",
          "mkt-cta-hover": "#0E76BC",
          "mkt-link": "#9FD2EC",
          "mkt-surface-soft": "#102435"
        }
      },
      "administration": {
        "ratio": "82 neutral / 15 green / 3 blue",
        "light": {
          "mkt-bg": "#FFFFFF",
          "mkt-bg-alt": "#F4FBEE",
          "mkt-surface": "#FFFFFF",
          "mkt-surface-soft": "#E8F5E0",
          "mkt-border": "#D3EBC3",
          "mkt-cta": "#6DBE45",
          "mkt-cta-hover": "#5DA539"
        },
        "dark": {
          "mkt-bg": "#121A12",
          "mkt-bg-alt": "#1D2C1C",
          "mkt-surface": "#212F20",
          "mkt-surface-soft": "#2A3D29",
          "mkt-border": "#3E7D24",
          "mkt-cta": "#8FD066"
        }
      }
    }
  },
  "typography": {
    "approved": {
      "display": "Clash Display",
      "body": "Satoshi",
      "editorial": "Cormorant Garamond",
      "utility": "DM Sans"
    },
    "forbidden": [
      "Inter",
      "Roboto",
      "Arial",
      "system-ui",
      "sans-serif",
      "-apple-system",
      "BlinkMacSystemFont"
    ]
  }
};

// CommonJS
if (typeof module !== 'undefined') module.exports = tokens;

// ESM
export default tokens;
