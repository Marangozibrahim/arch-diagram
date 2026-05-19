import { useEffect, useRef, useState } from "react";
import { Send, RefreshCw, ChevronRight } from "lucide-react";
import { useAIGenerate } from "../../hooks/useAIGenerate";
import { useUIStore } from "../../store/uiStore";
import { useRequireAuth } from "../../hooks/useRequireAuth";
import ChatMessage from "./ChatMessage";
import LoadingSpinner from "../shared/LoadingSpinner";

export default function AIChatPanel() {
  const [prompt, setPrompt] = useState("");
  const [refineMode, setRefineMode] = useState(false);
  const [lastPrompt, setLastPrompt] = useState("");
  const chatHistory = useUIStore((s) => s.chatHistory);
  const isGenerating = useUIStore((s) => s.isGenerating);
  const isChatOpen = useUIStore((s) => s.isChatOpen);
  const toggleChat = useUIStore((s) => s.toggleChat);
  const { generate } = useAIGenerate();
  const { requireAuth } = useRequireAuth();
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory]);

  const handleSubmit = async () => {
    if (!prompt.trim() || isGenerating) return;
    const p = prompt.trim();
    setLastPrompt(p);
    setPrompt("");
    await requireAuth(() => generate(p, refineMode)).catch(() => {});
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) handleSubmit();
  };

  if (!isChatOpen) {
    return (
      <button
        onClick={toggleChat}
        className="absolute right-0 top-1/2 -translate-y-1/2 bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-l-lg px-2 py-4 shadow-sm hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors z-10"
        title="Open AI panel"
      >
        <ChevronRight size={16} className="text-gray-500 dark:text-gray-400" />
      </button>
    );
  }

  return (
    <div className="w-80 bg-gray-50 dark:bg-gray-900 border-l border-gray-300 dark:border-gray-700 flex flex-col h-full shrink-0">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-700">
        <div>
          <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-100">AI Architect</h2>
          <p className="text-xs text-gray-400 dark:text-gray-500">Describe your system</p>
        </div>
        <button onClick={toggleChat} className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 dark:text-gray-500">
          <ChevronRight size={16} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {chatHistory.length === 0 && (
          <div className="text-center py-8">
            <p className="text-xs text-gray-400 dark:text-gray-500 leading-relaxed">
              Describe a system architecture in plain English. Claude will generate a meaningful diagram.
            </p>
            <p className="text-xs text-gray-300 dark:text-gray-600 mt-2">e.g. "E-commerce with API gateway, 3 services, PostgreSQL, Redis"</p>
          </div>
        )}
        {chatHistory.map((msg) => <ChatMessage key={msg.id} message={msg} />)}
        {isGenerating && (
          <div className="flex gap-2 items-center">
            <div className="w-6 h-6 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
              <LoadingSpinner size={12} />
            </div>
            <div className="bg-gray-100 dark:bg-gray-800 rounded-xl rounded-tl-sm px-3 py-2 text-sm text-gray-500 dark:text-gray-400 flex items-center gap-2">
              <LoadingSpinner size={12} /> Generating diagram...
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="p-3 border-t border-gray-100 dark:border-gray-700 space-y-2">
        <label className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 cursor-pointer">
          <input
            type="checkbox"
            checked={refineMode}
            onChange={(e) => setRefineMode(e.target.checked)}
            className="rounded"
          />
          Refine existing diagram
        </label>
        <div className="flex gap-2">
          <textarea
            className="flex-1 border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-400 placeholder-gray-400 dark:placeholder-gray-600 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200"
            rows={3}
            placeholder="Describe your architecture... (Ctrl+Enter to send)"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isGenerating}
          />
        </div>
        <div className="flex gap-2">
          {lastPrompt && (
            <button
              onClick={() => { setPrompt(lastPrompt); requireAuth(() => generate(lastPrompt, refineMode)).catch(() => {}); }}
              disabled={isGenerating}
              className="p-2 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400 disabled:opacity-50 transition-colors"
              title="Regenerate"
            >
              <RefreshCw size={14} />
            </button>
          )}
          <button
            onClick={handleSubmit}
            disabled={!prompt.trim() || isGenerating}
            className="flex-1 flex items-center justify-center gap-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg px-3 py-2 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isGenerating ? <LoadingSpinner size={14} /> : <Send size={14} />}
            Generate
          </button>
        </div>
      </div>
    </div>
  );
}
