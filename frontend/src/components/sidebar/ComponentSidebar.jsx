import { useState } from "react";
import { ChevronLeft } from "lucide-react";
import { COMPONENT_TYPES, CATEGORIES } from "../../utils/componentTypes";
import DraggableComponent from "./DraggableComponent";

const GLASS = "bg-white/90 dark:bg-gray-900/90 backdrop-blur-md border border-gray-200/60 dark:border-gray-700/60";

export default function ComponentSidebar() {
  const [collapsed, setCollapsed] = useState({});

  return (
    <div className={`fixed top-16 left-4 z-40 w-56 max-h-[calc(100vh-5rem)] rounded-xl shadow-2xl ${GLASS} flex flex-col overflow-hidden`}>
      <div className="px-3 py-2.5 border-b border-gray-200/60 dark:border-gray-700/60 shrink-0">
        <h2 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Components</h2>
      </div>
      <div className="flex-1 overflow-y-auto p-2 space-y-3">
        {CATEGORIES.map((category) => {
          const items = Object.entries(COMPONENT_TYPES).filter(([, m]) => m.category === category);
          if (!items.length) return null;
          const isCollapsed = collapsed[category];
          return (
            <div key={category}>
              <button
                className="w-full flex items-center justify-between px-1 mb-1.5 text-left"
                onClick={() => setCollapsed((p) => ({ ...p, [category]: !p[category] }))}
              >
                <span className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">{category}</span>
                <ChevronLeft
                  size={10}
                  className={`text-gray-300 dark:text-gray-600 transition-transform ${isCollapsed ? "rotate-90" : "-rotate-90"}`}
                />
              </button>
              {!isCollapsed && (
                <div className="space-y-1.5">
                  {items.map(([type, meta]) => (
                    <DraggableComponent key={type} type={type} meta={meta} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
