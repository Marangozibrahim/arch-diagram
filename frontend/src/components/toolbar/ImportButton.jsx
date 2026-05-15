import { Upload } from "lucide-react";
import { useImport } from "../../hooks/useImport";

export default function ImportButton() {
  const { fileRef, openPicker, handleFile } = useImport();

  return (
    <>
      <input
        ref={fileRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={(e) => { handleFile(e.target.files[0]); e.target.value = ""; }}
      />
      <button
        onClick={openPicker}
        title="Import diagram JSON"
        className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 transition-colors"
      >
        <Upload size={14} />
        Import
      </button>
    </>
  );
}
