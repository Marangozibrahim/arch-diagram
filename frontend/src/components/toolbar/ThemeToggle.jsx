import { Sun, Moon, Monitor } from "lucide-react";
import { useUIStore } from "../../store/uiStore";

const CYCLE = { system: "light", light: "dark", dark: "system" };
const ICONS = {
  system: <Monitor size={14} />,
  light: <Sun size={14} />,
  dark: <Moon size={14} />,
};
const TITLES = { system: "System theme", light: "Light", dark: "Dark" };

export default function ThemeToggle() {
  const theme = useUIStore((s) => s.theme);
  const setTheme = useUIStore((s) => s.setTheme);

  return (
    <button
      onClick={() => setTheme(CYCLE[theme])}
      title={TITLES[theme]}
      className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 dark:text-gray-400 transition-colors"
    >
      {ICONS[theme]}
    </button>
  );
}
