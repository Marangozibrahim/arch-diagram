import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import { useDiagramStore } from "../../store/diagramStore";
import { useAuthStore } from "../../store/authStore";
import { createShareLink } from "../../api/diagrams";

export default function ShareButton() {
  const diagramId = useDiagramStore((s) => s.diagramId);
  const diagramUserId = useDiagramStore((s) => s.userId);
  const user = useAuthStore((s) => s.user);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);

  // Only show for owner of a saved diagram
  if (!diagramId || !user || diagramUserId !== user.id) return null;

  const handleShare = async () => {
    setLoading(true);
    try {
      const { token } = await createShareLink(diagramId);
      const url = `${window.location.origin}/join/${token}`;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleShare}
      disabled={loading}
      title="Copy share link"
      className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-zinc-700 hover:bg-gray-50 dark:hover:bg-zinc-800 text-gray-700 dark:text-zinc-300 transition-colors disabled:opacity-50"
    >
      {copied ? (
        <Check size={12} className="text-green-500" />
      ) : (
        <Share2 size={12} />
      )}
      {copied ? "Copied!" : "Share"}
    </button>
  );
}
