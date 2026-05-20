import { useEffect, useRef, useState } from "react";
import { Upload, X, FileJson, ClipboardPaste } from "lucide-react";
import { useImport } from "../../hooks/useImport";

export default function ImportModal({ onClose }) {
  const [tab, setTab] = useState("paste"); // "paste" | "file"
  const [json, setJson] = useState("");
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef(null);
  const { handleFile, handleJSON } = useImport();

  // Close on Escape
  useEffect(() => {
    const handler = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  const tryImportJSON = (text) => {
    const result = handleJSON(text);
    if (result.error) { setError(result.error); return; }
    onClose();
  };

  const tryImportFile = async (file) => {
    if (!file) return;
    const result = await handleFile(file);
    if (result && result.error) { setError(result.error); return; }
    onClose();
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) { setTab("file"); tryImportFile(file); }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-gray-50 dark:bg-zinc-900 rounded-xl shadow-2xl border border-gray-300 dark:border-zinc-700 w-full max-w-lg mx-4 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-zinc-700">
          <h2 className="text-sm font-semibold text-gray-800 dark:text-zinc-100">Import Diagram</h2>
          <button onClick={onClose} className="p-1 rounded hover:bg-gray-100 dark:hover:bg-zinc-800 text-gray-500 dark:text-zinc-400 transition-colors">
            <X size={16} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200 dark:border-zinc-700">
          {[
            { id: "paste", icon: ClipboardPaste, label: "Paste JSON" },
            { id: "file",  icon: FileJson,       label: "Upload File" },
          ].map(({ id, icon: Icon, label }) => (
            <button
              key={id}
              onClick={() => { setTab(id); setError(""); }}
              className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-colors ${
                tab === id
                  ? "border-blue-500 text-blue-600 dark:text-blue-400"
                  : "border-transparent text-gray-500 dark:text-zinc-400 hover:text-gray-700 dark:hover:text-gray-300"
              }`}
            >
              <Icon size={14} />
              {label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-5 flex flex-col gap-4">
          {tab === "paste" ? (
            <>
              <textarea
                autoFocus
                value={json}
                onChange={(e) => { setJson(e.target.value); setError(""); }}
                placeholder='{"nodes": [...], "edges": [...]}'
                spellCheck={false}
                className="w-full h-48 px-3 py-2 text-xs font-mono rounded-lg border border-gray-200 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-800 text-gray-800 dark:text-zinc-200 resize-none focus:outline-none focus:ring-1 focus:ring-blue-400 placeholder-gray-400 dark:placeholder-gray-600"
              />
              <button
                onClick={() => tryImportJSON(json)}
                disabled={!json.trim()}
                className="flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-blue-500 hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed text-white transition-colors"
              >
                <Upload size={14} />
                Import
              </button>
            </>
          ) : (
            <>
              <div
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                onClick={() => fileRef.current?.click()}
                className={`flex flex-col items-center justify-center gap-3 h-40 rounded-lg border-2 border-dashed cursor-pointer transition-colors ${
                  dragging
                    ? "border-blue-400 bg-blue-50 dark:bg-blue-950/30"
                    : "border-gray-300 dark:border-zinc-600 hover:border-blue-400 hover:bg-gray-50 dark:hover:bg-zinc-800"
                }`}
              >
                <FileJson size={28} className="text-gray-400 dark:text-zinc-500" />
                <p className="text-sm text-gray-500 dark:text-zinc-400">
                  Drop JSON file here or <span className="text-blue-500 font-medium">browse</span>
                </p>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(e) => { tryImportFile(e.target.files[0]); e.target.value = ""; }}
              />
            </>
          )}

          {error && (
            <p className="text-xs text-red-500 dark:text-red-400 bg-red-50 dark:bg-red-950/30 px-3 py-2 rounded-lg border border-red-200 dark:border-red-800">
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
