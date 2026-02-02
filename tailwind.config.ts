import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: ["./pages/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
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
        cta: {
          DEFAULT: "hsl(var(--cta))",
          foreground: "hsl(var(--cta-foreground))",
        },
        success: {
          DEFAULT: "hsl(var(--success))",
          foreground: "hsl(var(--success-foreground))",
        },
        warning: {
          DEFAULT: "hsl(var(--warning))",
          foreground: "hsl(var(--warning-foreground))",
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
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },
        sector: {
          fiber: "hsl(var(--sector-fiber))",
          copper: "hsl(var(--sector-copper))",
        },
        praxedo: {
          blue: "#1a365d",
          red: "#dc2626",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "fade-in": {
          from: { opacity: "0", transform: "translateY(10px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "slide-in": {
          from: { opacity: "0", transform: "translateX(-10px)" },
          to: { opacity: "1", transform: "translateX(0)" },
        },
        "scale-in": {
          from: { transform: "scale(0.8)", opacity: "0" },
          to: { transform: "scale(1)", opacity: "1" },
        },
        "pulse-attention": {
          "0%, 100%": { boxShadow: "0 0 0 0 rgba(239, 68, 68, 0.2)" },
          "50%": { boxShadow: "0 0 0 3px rgba(239, 68, 68, 0)" },
        },
        "shimmer": {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(100%)" },
        },
        "float": {
          "0%, 100%": { transform: "translateY(0) rotate(-2deg)" },
          "50%": { transform: "translateY(-8px) rotate(2deg)" },
        },
        "air-stream": {
          "0%": { transform: "translateY(30px) scaleY(0.3)", opacity: "0" },
          "50%": { opacity: "0.6" },
          "100%": { transform: "translateY(-10px) scaleY(1)", opacity: "0" },
        },
        "air-wave": {
          "0%": { transform: "translateY(20px) scale(0.5)", opacity: "0" },
          "40%": { opacity: "0.4" },
          "100%": { transform: "translateY(-5px) scale(1.2)", opacity: "0" },
        },
        "jarod-takeoff": {
          "0%": { transform: "translateX(-50%) translateY(100vh)", opacity: "1" },
          "30%": { transform: "translateX(-50%) translateY(40vh) rotate(5deg)", opacity: "1" },
          "60%": { transform: "translateX(-50%) translateY(-20vh) rotate(15deg)", opacity: "1" },
          "85%": { transform: "translateX(-50%) translateY(-60vh) rotate(22deg)", opacity: "1" },
          "100%": { transform: "translateX(-50%) translateY(-120vh) rotate(30deg)", opacity: "0" },
        },
        "explosion-particle": {
          "0%": { 
            transform: "translate(-50%, -50%) rotate(var(--angle)) translateY(0)", 
            opacity: "1",
            scale: "1"
          },
          "100%": { 
            transform: "translate(-50%, -50%) rotate(var(--angle)) translateY(calc(var(--distance) * -1))", 
            opacity: "0",
            scale: "0"
          },
        },
        "explosion-sparkle": {
          "0%": { 
            transform: "translate(-50%, -50%) rotate(var(--angle)) translateY(0) scale(0)", 
            opacity: "0"
          },
          "30%": { 
            opacity: "1",
            scale: "1.5"
          },
          "100%": { 
            transform: "translate(-50%, -50%) rotate(var(--angle)) translateY(calc(var(--distance) * -1)) scale(0)", 
            opacity: "0"
          },
        },
        "explosion-flash": {
          "0%": { transform: "scale(0)", opacity: "1" },
          "50%": { transform: "scale(1.5)", opacity: "0.8" },
          "100%": { transform: "scale(2)", opacity: "0" },
        },
        "button-shake": {
          "0%, 100%": { transform: "translateX(0)" },
          "10%, 30%, 50%, 70%, 90%": { transform: "translateX(-2px)" },
          "20%, 40%, 60%, 80%": { transform: "translateX(2px)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-in": "fade-in 0.3s ease-out",
        "slide-in": "slide-in 0.3s ease-out",
        "scale-in": "scale-in 0.2s ease-out",
        "pulse-attention": "pulse-attention 2.5s ease-in-out infinite",
        "shimmer": "shimmer 1.5s infinite",
        "float": "float 3s ease-in-out infinite",
        "jarod-takeoff": "jarod-takeoff 2.5s ease-out forwards",
        "explosion-particle": "explosion-particle 1s ease-out forwards",
        "explosion-sparkle": "explosion-sparkle 1.2s ease-out forwards",
        "explosion-flash": "explosion-flash 0.6s ease-out forwards",
        "button-shake": "button-shake 0.5s ease-in-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
