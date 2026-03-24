import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../api/axios.js";
import { QRCodeSVG } from "qrcode.react";

export const QRDisplay = () => {
  const { recordId } = useParams();
  const { token } = useAuth();
  const navigate = useNavigate();

  const [qrData, setQrData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    // fetch QR for a specific record if recordId provided, otherwise fetch user's QR
    const path = recordId ? `/medical/qr/${recordId}` : "/medical/qr";
    api.get(path, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    })
      .then((res) => { setQrData(res.data); setLoading(false); })
      .catch((err) => {
        setError(err.response?.data?.message || "Failed to generate QR code.");
        setLoading(false);
      });
  }, [recordId, token]);

  const handleDownload = () => {
    if (!qrData?.qrDataUrl) return;
    const link = document.createElement("a");
    link.href = qrData.qrDataUrl;
    link.download = `medical-qr-${recordId}.png`;
    link.click();
  };

  if (loading) return <div className="med-loading">Generating QR code…</div>;
  if (error)   return <div className="med-error">{error}</div>;

  return (
    <div className="qr-page">
      <div className="qr-card">
        <h1 className="qr-title">Emergency QR Code</h1>
        <p className="qr-subtitle">
          Scan this code to view emergency medical information without logging in.
        </p>

        <div className="qr-wrapper">
          {qrData?.qrDataUrl ? (
            <img src={qrData.qrDataUrl} alt="QR" style={{ width: 260, height: 260 }} />
          ) : (
            <QRCodeSVG
              value={qrData.recordUrl}
              size={260}
              bgColor="#ffffff"
              fgColor="#0f172a"
              level="H"
              includeMargin
            />
          )}
        </div>

        <p className="qr-url">{qrData.recordUrl}</p>

        <div className="qr-actions">
          <button className="btn-primary" onClick={handleDownload}>
            ⬇ Download PNG
          </button>
          <button className="btn-outline" onClick={() => navigate(`/record/${recordId}`)}>
            View Record
          </button>
          <button className="btn-secondary" onClick={() => navigate("/medical/dashboard")}>
            Back to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
};
