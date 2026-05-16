import { useCollabStore } from "../../store/collaborationStore";

export default function PresenceAvatars() {
  const mySession = useCollabStore((s) => s.mySession);
  const peers = useCollabStore((s) => s.peers);

  const allSessions = [
    ...(mySession ? [{ ...mySession, isMe: true }] : []),
    ...Object.values(peers).map((p) => ({ ...p, isMe: false })),
  ];

  if (allSessions.length <= 1) return null;

  return (
    <div className="flex items-center -space-x-1.5" title="Active collaborators">
      {allSessions.map((s) => (
        <div
          key={s.session_id}
          className="w-6 h-6 rounded-full border-2 border-white dark:border-gray-900 flex items-center justify-center text-[9px] font-bold text-white shrink-0"
          style={{ background: s.color, zIndex: s.isMe ? 10 : undefined }}
          title={s.isMe ? `${s.display_name} (you)` : s.display_name}
        >
          {s.display_name.replace("User ", "U")}
        </div>
      ))}
    </div>
  );
}
