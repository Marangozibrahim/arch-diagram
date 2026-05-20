import { useState } from "react";
import { Upload } from "lucide-react";
import ImportModal from "./ImportModal";

export default function ImportButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        title="Import diagram JSON"
        className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-zinc-700 hover:bg-gray-50 dark:hover:bg-zinc-800 text-gray-700 dark:text-zinc-300 transition-colors"
      >
        <Upload size={14} />
        Import
      </button>
      {open && <ImportModal onClose={() => setOpen(false)} />}
    </>
  );
}
