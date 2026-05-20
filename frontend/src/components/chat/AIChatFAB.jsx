import { MessageSquare, X } from "lucide-react";
import { useUIStore } from "../../store/uiStore";

const GLASS = "bg-white/90 dark:bg-gray-900/90 backdrop-blur-md border border-gray-200/60 dark:border-gray-700/60";

export default function AIChatFAB() {
  const isChatOpen = useUIStore((s) => s.isChatOpen);
  const toggleChat = useUIStore((s) => s.toggleChat);

  return (
    <button
      onClick={toggleChat}
      title={isChatOpen ? "Close AI chat" : "Open AI chat"}
      className={`w-10 h-10 rounded-full ${GLASS} shadow-lg flex items-center justify-center hover:bg-white dark:hover:bg-gray-800 transition-colors`}
    >
      {isChatOpen
        ? <X size={16} className="text-gray-700 dark:text-gray-300" />
        : <MessageSquare size={16} className="text-blue-500" />
      }
    </button>
  );
}
