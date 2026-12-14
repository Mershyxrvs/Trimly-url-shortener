/** @type {import('tailwindcss').Config} */
// Single source of truth for raw hex values — also consumed by src/lib/theme.js (JS-side charts/toasts)
const palette = require("./src/lib/palette.json");

module.exports = {
  darkMode: ["class"],
  content: [
    './pages/**/*.{js,jsx}',
    './components/**/*.{js,jsx}',
    './app/**/*.{js,jsx}',
    './src/**/*.{js,jsx}',
  ],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "1.5rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },

        /* Dopamine / Maximalist palette — defined in src/lib/palette.json */
        "max-bg": palette.bg,
        "max-muted": palette.muted,
        "max-magenta": palette.magenta,
        "max-cyan": palette.cyan,
        "max-yellow": palette.yellow,
        "max-orange": palette.orange,
        "max-purple": palette.purple,
      },
      fontFamily: {
        heading: ["Outfit", "sans-serif"],
        body: ["DM Sans", "sans-serif"],
        display: ["Bangers", "cursive"],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      boxShadow: {
        glow: "0 0 20px rgba(255,58,242,0.5), 0 0 40px rgba(0,245,212,0.3)",
        "glow-lg":
          "0 0 40px rgba(255,58,242,0.6), 0 0 80px rgba(255,230,0,0.4), 0 0 120px rgba(123,47,255,0.3)",
        multi: "8px 8px 0 #FFE600, 16px 16px 0 #FF3AF2",
        "multi-lg": "12px 12px 0 #00F5D4, 24px 24px 0 #FF3AF2, 36px 36px 0 #FFE600",
        "multi-sm": "4px 4px 0 #FFE600, 8px 8px 0 #FF3AF2",
      },
      keyframes: {
        float: {
          "0%, 100%": {transform: "translateY(0) rotate(0deg)"},
          "50%": {transform: "translateY(-20px) rotate(5deg)"},
        },
        "float-reverse": {
          "0%, 100%": {transform: "translateY(0) rotate(0deg)"},
          "50%": {transform: "translateY(20px) rotate(-5deg)"},
        },
        "pulse-glow": {
          "0%, 100%": {boxShadow: "0 0 20px rgba(255,58,242,0.5)"},
          "50%": {
            boxShadow:
              "0 0 40px rgba(255,58,242,0.8), 0 0 60px rgba(0,245,212,0.5)",
          },
        },
        "gradient-shift": {
          "0%": {backgroundPosition: "0% 50%"},
          "50%": {backgroundPosition: "100% 50%"},
          "100%": {backgroundPosition: "0% 50%"},
        },
        "spin-slow": {
          from: {transform: "rotate(0deg)"},
          to: {transform: "rotate(360deg)"},
        },
        wiggle: {
          "0%, 100%": {transform: "rotate(-3deg)"},
          "50%": {transform: "rotate(3deg)"},
        },
        "bounce-subtle": {
          "0%, 100%": {transform: "translateY(0)"},
          "50%": {transform: "translateY(-10px)"},
        },
        "accordion-down": {
          from: {height: "0"},
          to: {height: "var(--radix-accordion-content-height)"},
        },
        "accordion-up": {
          from: {height: "var(--radix-accordion-content-height)"},
          to: {height: "0"},
        },
        "slide-up": {
          from: {opacity: "0", transform: "translateY(20px)"},
          to: {opacity: "1", transform: "translateY(0)"},
        },
        "fade-in": {
          from: {opacity: "0"},
          to: {opacity: "1"},
        },
      },
      animation: {
        float: "float 6s ease-in-out infinite",
        "float-reverse": "float-reverse 5s ease-in-out infinite",
        "pulse-glow": "pulse-glow 2s ease-in-out infinite",
        "gradient-shift": "gradient-shift 4s ease infinite",
        "spin-slow": "spin-slow 20s linear infinite",
        wiggle: "wiggle 1s ease-in-out infinite",
        "bounce-subtle": "bounce-subtle 2s ease-in-out infinite",
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "slide-up": "slide-up 0.4s ease-out both",
        "fade-in": "fade-in 0.4s ease-out both",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
}
