import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getDiagramByShareToken } from "../api/diagrams";

export default function JoinPage() {
  const { token } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    getDiagramByShareToken(token)
      .then((diagram) => {
        navigate(`/?diagram=${diagram.id}&share_token=${token}`, { replace: true });
      })
      .catch(() => {
        navigate("/", { replace: true });
      });
  }, [token]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-zinc-900 flex items-center justify-center">
      <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );
}
