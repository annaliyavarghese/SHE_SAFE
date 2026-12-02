import { Siren } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function FloatingSOSButton() {
  const { user, setSosModalOpen } = useAuth();
  if (!user) return null;

  return (
    <button
      type="button"
      className="floating-sos-btn"
      aria-label="Open Emergency SOS"
      title="Emergency SOS Alert"
      onClick={() => setSosModalOpen(true)}
    >
      <Siren size={22} />
      <span>SOS</span>
    </button>
  );
}