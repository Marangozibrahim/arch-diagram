import { Bot, User } from "lucide-react";

export default function ChatMessage({ message }) {
  const isUser = message.role === "user";
  return (
    <div className={`flex gap-2 ${isUser ? "flex-row-reverse" : "flex-row"}`}>
      <div className={`shrink-0 w-6 h-6 rounded-full flex items-center justify-center ${isUser ? "bg-blue-500" : "bg-gray-200 dark:bg-zinc-700"}`}>
        {isUser
          ? <User size={12} className="text-white" />
          : <Bot size={12} className="text-gray-600 dark:text-zinc-300" />}
      </div>
      <div
        className={`max-w-[85%] rounded-xl px-3 py-2 text-sm leading-relaxed ${
          isUser ? "bg-blue-500 text-white rounded-tr-sm" : "bg-gray-100 dark:bg-zinc-800 text-gray-800 dark:text-zinc-200 rounded-tl-sm"
        }`}
      >
        {message.content}
      </div>
    </div>
  );
}
