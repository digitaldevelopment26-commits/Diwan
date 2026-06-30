import { Sun, Moon } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";

export default function ThemeToggle({ className = "" }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      title={isDark ? "Switch to light theme" : "Switch to dark theme"}
      className={`flex items-center justify-center w-9 h-9 rounded-full border transition-all duration-200 ${className}`}
      style={{ borderColor: "rgba(201,119,78,0.45)", color: "#F5EDE4", background: "transparent" }}
      onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(201,119,78,0.14)"; }}
      onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = "transparent"; }}
    >
      {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
    </button>
  );
}
