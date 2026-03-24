import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../api/axios.js";

export const MedicalDashboard = () => {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [records, setRecords] = useState([]);
  const [qrData, setQrData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const authHeader = { Authorization: `Bearer ${token}` };

    Promise.all([
      api.get("/medical/user-records", { headers: authHeader }),
      api.get("/medical/qr", { headers: authHeader })
    ])
      .then(([recordsRes, qrRes]) => {
        setRecords(recordsRes.data.records);
        setQrData(qrRes.data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.response?.data?.message || "Failed to load dashboard.");
        setLoading(false);
      });
  }, [token]);

  if (loading) return <div className="med-loading">Loading your records…</div>;
  if (error)   return <div className="med-error">{error}</div>;

  return (
    <div className="med-dashboard">
      <div className="med-dashboard-header">
        <h1>Welcome to Your Medical Dashboard</h1>
        <p>Every patient has one QR code. Uploaded reports appear below.</p>
      </div>

      <div className="card-grid">
        <div className="card card-qr">
          <h2>Your Medical QR</h2>
          {qrData?.qrDataUrl ? (
            <img src={qrData.qrDataUrl} alt="Medical QR" className="qr-preview" />
          ) : (
            <p>Loading QR...</p>
          )}
          <p className="qr-link">{qrData?.qrCodeUrl || "Not available"}</p>
          <button className="btn-primary" onClick={() => navigate("/medical/qr")}>View QR</button>
        </div>

        <div className="card card-actions">
          <h2>Quick Actions</h2>
          <button className="btn-secondary" onClick={() => navigate("/profile/edit")}>Edit Profile</button>
          <button className="btn-secondary" onClick={() => navigate("/medical/upload")}>Upload Report</button>
          <button className="btn-secondary" onClick={() => window.location.reload()}>Refresh</button>
        </div>
      </div>

      <section className="reports-header">
        <h2>Uploaded Medical Reports</h2>
      </section>

      {records.length === 0 ? (
        <div className="med-empty">
          <p>No medical records yet.</p>
          <button className="btn-secondary" onClick={() => navigate("/medical/upload")}>
            Upload your first PDF
          </button>
        </div>
      ) : (
        <div className="records-grid">
          {records.map((rec) => {
            const sd = rec.structuredData || {};
            const ai = rec.aiAnalysis || {};
            const risk = (ai.risk_level || "").toLowerCase();
            const riskColor = risk === "high" ? "#ef4444" : risk === "medium" ? "#f97316" : "#10b981";
            return (
              <div key={rec.id} className="record-card">
                <div className="record-card-header">
                  <span className="record-name">{sd.patient_name || "Unknown Patient"}</span>
                  <span className="record-date">
                    {new Date(rec.createdAt).toLocaleDateString()}
                  </span>
                </div>
                {ai && ai.risk_level && (
                  <div style={{ padding: 8 }}>
                    <span style={{ background: riskColor, color: "white", padding: "4px 8px", borderRadius: 6 }}>
                      Risk: {ai.risk_level}
                    </span>
                  </div>
                )}
                <div className="record-badges">
                  {sd.blood_group && (
                    <span className="badge badge--blood">🩸 {sd.blood_group}</span>
                  )}
                  {sd.allergies?.length > 0 && (
                    <span className="badge badge--allergy">
                      ⚠️ {sd.allergies.length} allerg{sd.allergies.length === 1 ? "y" : "ies"}
                    </span>
                  )}
                  {sd.medications?.length > 0 && (
                    <span className="badge badge--med">
                      💊 {sd.medications.length} med{sd.medications.length === 1 ? "" : "s"}
                    </span>
                  )}
                </div>
                <div className="record-card-actions">
                  <button
                    className="btn-outline"
                    onClick={() => navigate(`/record/${rec.id}`)}
                  >
                    View Details
                  </button>
                  <button
                    className="btn-primary"
                    onClick={() => navigate("/medical/qr")}
                  >
                    Your QR
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
