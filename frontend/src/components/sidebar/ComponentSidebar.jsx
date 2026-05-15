import { useState } from "react";
import { ChevronLeft } from "lucide-react";
import { COMPONENT_TYPES, CATEGORIES } from "../../utils/componentTypes";
import { useUIStore } from "../../store/uiStore";
import DraggableComponent from "./DraggableComponent";

export default function ComponentSidebar() {
  const isSidebarOpen = useUIStore((s) => s.isSidebarOpen);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);
  const [collapsed, setCollapsed] = useState({});

  if (!isSidebarOpen) {
    return (
      <button
        onClick={toggleSidebar}
        className="bg-gray-50 dark:bg-gray-900 border-r border-gray-300 dark:border-gray-700 w-8 flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors shrink-0"
        title="Open component library"
      >
        <ChevronLeft size={16} className="text-gray-400 dark:text-gray-500 rotate-180" />
      </button>
    );
  }

  return (
    <div className="w-52 bg-gray-50 dark:bg-gray-900 border-r border-gray-300 dark:border-gray-700 flex flex-col shrink-0 h-full">
      <div className="flex items-center justify-between px-3 py-3 border-b border-gray-100 dark:border-gray-700">
        <h2 className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">Components</h2>
        <button onClick={toggleSidebar} className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 dark:text-gray-500">
          <ChevronLeft size={14} />
        </button>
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
