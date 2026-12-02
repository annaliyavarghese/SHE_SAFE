import { Shield } from "lucide-react";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <Shield size={18} color="#f43f5e" />
          <span>
            <strong>SheSafe</strong> — Women Safety &amp; Emergency Response Platform
          </span>
        </div>

        <div className="footer-helplines">
          <a href="tel:112" className="helpline-pill">National Emergency: 112</a>
          <a href="tel:100" className="helpline-pill">Police: 100</a>
          <a href="tel:1091" className="helpline-pill">Women Helpline: 1091</a>
          <a href="tel:108" className="helpline-pill">Ambulance: 108</a>
        </div>
      </div>
    </footer>
  );
}