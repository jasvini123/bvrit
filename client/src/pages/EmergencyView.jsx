import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../api/axios.js";

export const EmergencyView = () => {
  const params = useParams();
  const { token } = useAuth();

  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [scanInfo, setScanInfo] = useState(null);

  useEffect(() => {
    const userId = params.userId;
    const recordId = params.recordId;
    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    if (userId) {
      api.get(`/medical/medical-profile/${userId}`)
        .then((res) => {
          // show first report if available
          const rep = res.data.reports?.[0] || null;
          setRecord(rep || { structuredData: {}, createdAt: null });
          setLoading(false);
        })
        .catch((err) => {
          setError(err.response?.data?.message || "Profile not found.");
          setLoading(false);
        });
      return;
    }

    if (recordId) {
      api.get(`/medical/${recordId}`, { headers })
        .then((res) => { setRecord(res.data.record); setLoading(false); })
        .catch((err) => {
          setError(err.response?.data?.message || "Record not found.");
          setLoading(false);
        });
      return;
    }

    setError("No valid id provided");
    setLoading(false);
  }, [params, token]);

  if (loading) return <div className="ev-loading">Loading emergency record…</div>;
  if (error)   return <div className="ev-error">{error}</div>;

  const sd = record?.structuredData || {};
  const ai = record?.aiAnalysis || {};
  const isFullRecord = Boolean(sd.chronic_conditions !== undefined && sd.age !== undefined);

  return (
    <div className="ev-page">
      <div className="ev-banner">
        <span className="ev-banner-icon">🚨</span>
        <span>EMERGENCY MEDICAL INFORMATION</span>
      </div>

      <div className="ev-card">
        <div className="ev-section">
          <h2 className="ev-section-title">Patient</h2>
          <p className="ev-field">
            <span className="ev-label">Name</span>
            <span className="ev-value">{sd.patient_name || "—"}</span>
          </p>
          {isFullRecord && (
            <p className="ev-field">
              <span className="ev-label">Age</span>
              <span className="ev-value">{sd.age || "—"}</span>
            </p>
          )}
          <p className="ev-field">
            <span className="ev-label">Blood Group</span>
            <span className="ev-value ev-blood">{sd.blood_group || "—"}</span>
          </p>
        </div>

        <div className="ev-section">
          <h2 className="ev-section-title">Allergies</h2>
          {sd.allergies?.length > 0 ? (
            <ul className="ev-list ev-list--allergy">
              {sd.allergies.map((a, i) => <li key={i}>{a}</li>)}
            </ul>
          ) : <p className="ev-none">None reported</p>}
        </div>

        {isFullRecord && (
          <div className="ev-section">
            <h2 className="ev-section-title">Chronic Conditions</h2>
            {sd.chronic_conditions?.length > 0 ? (
              <ul className="ev-list">
                {sd.chronic_conditions.map((c, i) => <li key={i}>{c}</li>)}
              </ul>
            ) : <p className="ev-none">None reported</p>}
          </div>
        )}

        {isFullRecord && (
          <div className="ev-section">
            <h2 className="ev-section-title">Current Medications</h2>
            {sd.medications?.length > 0 ? (
              <ul className="ev-list ev-list--med">
                {sd.medications.map((m, i) => <li key={i}>{m}</li>)}
              </ul>
            ) : <p className="ev-none">None reported</p>}
          </div>
        )}

        <div className="ev-section ev-section--emergency">
          <h2 className="ev-section-title">⚡ Emergency Notes</h2>
          <p className="ev-emergency-text">{sd.emergency_notes || ai.important_notes || "No special notes."}</p>
        </div>

        {ai && (ai.diagnosis || ai.medications?.length > 0) && (
          <div className="ev-section">
            <h2 className="ev-section-title">AI Analysis</h2>
            {ai.diagnosis && (
              <p className="ev-field"><strong>Diagnosis:</strong> {ai.diagnosis}</p>
            )}
            {ai.risk_level && (
              <p className="ev-field"><strong>Risk Level:</strong> {ai.risk_level}</p>
            )}
            {ai.medications?.length > 0 && (
              <div>
                <strong>Medications:</strong>
                <ul>{ai.medications.map((m, i) => <li key={i}>{m}</li>)}</ul>
              </div>
            )}
            {ai.allergies?.length > 0 && (
              <div>
                <strong>Allergies:</strong>
                <ul>{ai.allergies.map((a, i) => <li key={i}>{a}</li>)}</ul>
              </div>
            )}
          </div>
        )}

        {!isFullRecord && (
          <p className="ev-limited-notice">
            🔒 Login to view the full medical record including conditions and medications.
          </p>
        )}

        <p className="ev-timestamp">
          Record created: {record?.createdAt ? new Date(record.createdAt).toLocaleString() : "—"}
        </p>

        {scanInfo ? (
          <div className="ev-scan-meta">
            <h3>Scan Info</h3>
            <p>Scanned: {new Date(scanInfo.time).toLocaleString()}</p>
            <p>Location: {scanInfo.approx || `${scanInfo.lat || "—"}, ${scanInfo.lng || "—"}`}</p>
          </div>
        ) : (
          <div className="ev-scan-meta">
            <ScanMetadataRecorder record={record} setScanInfo={setScanInfo} />
          </div>
        )}
      </div>
    </div>
  );
};

function ScanMetadataRecorder({ record, setScanInfo }) {
  // capture geolocation and send to server
  const doRecord = async () => {
    try {
      const t = new Date();
      if (!navigator?.geolocation) {
        setScanInfo({ time: t.toISOString(), approx: "Geolocation not available" });
        return;
      }
      navigator.geolocation.getCurrentPosition(async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const approx = `~${lat.toFixed(2)},${lng.toFixed(2)}`;
        setScanInfo({ time: t.toISOString(), lat, lng, approx });
        // try to log scan to server
        try {
          await fetch(window.location.origin + "/api/medical/scan", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ recordId: record?.id, userId: record?.userId, lat, lng, approx })
          });
        } catch (err) {
          console.warn("Failed to log scan to server", err);
        }
      }, (err) => {
        setScanInfo({ time: t.toISOString(), approx: `Unable to get location: ${err?.message}` });
      }, { timeout: 5000 });
    } catch (err) {
      setScanInfo({ time: new Date().toISOString(), approx: "Error capturing location" });
    }
  };

  return (
    <div>
      <button className="btn-primary" onClick={doRecord}>Record scan time & location</button>
      <p className="ev-scan-note">This will request your browser location and record a timestamp for audit purposes.</p>
    </div>
  );
}
