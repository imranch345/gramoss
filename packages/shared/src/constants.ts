export const IG_COLORS = {
  light: {
    bgPrimary: "#FFFFFF",
    bgSecondary: "#FAFAFA",
    bgElevated: "#FFFFFF",
    textPrimary: "#000000",
    textSecondary: "#737373",
    textLink: "#00376B",
    border: "#DBDBDB",
    borderLight: "#EFEFEF",
    accentBlue: "#0095F6",
    accentBlueHover: "#1877F2",
    danger: "#ED4956",
    hoverSurface: "rgba(0, 0, 0, 0.05)",
  },
  dark: {
    bgPrimary: "#000000",
    bgSecondary: "#121212",
    bgElevated: "#262626",
    textPrimary: "#F5F5F5",
    textSecondary: "#A8A8A8",
    textLink: "#E0F1FF",
    border: "#262626",
    borderLight: "#363636",
    accentBlue: "#0095F6",
    accentBlueHover: "#1877F2",
    danger: "#ED4956",
    hoverSurface: "rgba(255, 255, 255, 0.1)",
  },
  storyGradient: ["#FEDA75", "#FA7E1E", "#D62976", "#962FBF", "#4F5BD5"] as const,
} as const;

export const MEDIA_FILTERS = [
  { id: "normal", label: "Original", cssFilter: "none" },
  { id: "clarendon", label: "Clarendon", cssFilter: "contrast(1.2) saturate(1.35)" },
  { id: "gingham", label: "Gingham", cssFilter: "brightness(1.05) hue-rotate(-10deg)" },
  { id: "moon", label: "Moon", cssFilter: "grayscale(1) contrast(1.1) brightness(1.1)" },
  { id: "lark", label: "Lark", cssFilter: "contrast(0.9) brightness(1.1) saturate(1.1)" },
  { id: "reyes", label: "Reyes", cssFilter: "sepia(0.22) brightness(1.1) contrast(0.85) saturate(0.75)" },
  { id: "juno", label: "Juno", cssFilter: "sepia(0.15) contrast(1.15) saturate(1.4)" },
  { id: "slumber", label: "Slumber", cssFilter: "saturate(0.66) brightness(1.05)" },
] as const;

export const RATE_LIMITS = {
  auth: { windowMs: 15 * 60 * 1000, maxRequests: 20 },
  write: { windowMs: 60 * 1000, maxRequests: 30 },
  read: { windowMs: 60 * 1000, maxRequests: 180 },
} as const;
