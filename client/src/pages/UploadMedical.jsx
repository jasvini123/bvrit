import { useState, useRef, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../api/axios.js";

export const UploadMedical = () => {
  const { token } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [dragging, setDragging] = useState(false);
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("idle"); // idle | uploading | success | error
  const [error, setError] = useState("");
  const [documents, setDocuments] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(true);

  // Fetch documents on mount
  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      setLoadingDocs(true);
      const res = await api.get("/documents");
      console.log("[UploadMedical] fetched documents:", res.data);
      setDocuments(res.data.documents || []);
    } catch (err) {
      console.error("[UploadMedical] fetch documents error:", err);
    } finally {
      setLoadingDocs(false);
    }
  };

  const handleFile = (f) => {
    if (!f) return;
    const allowed = ["application/pdf", "image/jpeg", "image/png"];
    if (!allowed.includes(f.type)) {
      setError("Only PDF, JPG or PNG files are accepted.");
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      setError("File exceeds the 5 MB limit.");
      return;
    }
    setError("");
    setFile(f);
  };

  const onDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files?.[0];
    handleFile(f);
  }, []);

  const onDragOver = (e) => { e.preventDefault(); setDragging(true); };
  const onDragLeave = () => setDragging(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) { setError("Please select a file."); return; }

    console.log("[UploadMedical] selected file:", file);
    const formData = new FormData();
    formData.append("file", file);

    setStatus("uploading");
    setProgress(0);
    setError("");

    try {
      const res = await api.post("/documents/upload", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        onUploadProgress: (e) => {
          if (e.total) setProgress(Math.round((e.loaded / e.total) * 100));
        }
      });

      console.log("[UploadMedical] response:", res.data);
      setStatus("success");
      setFile(null);
      setProgress(0);
      
      // Refresh documents list
      await fetchDocuments();
      
      // Reset after 2 seconds
      setTimeout(() => {
        setStatus("idle");
      }, 2000);
    } catch (err) {
      console.error("[UploadMedical] upload error:", err);
      setError(err.response?.data?.message || "Upload failed. Please try again.");
      setStatus("error");
    }
  };

  const getRiskColor = (riskLevel) => {
    switch (String(riskLevel).toLowerCase()) {
      case "high":
        return "#ef4444"; // red
      case "medium":
        return "#f97316"; // orange
      case "low":
        return "#10b981"; // green
      default:
        return "#6b7280"; // gray
    }
  };

  return (
    <div className="upload-page">
      <div className="upload-card">
        <h1 className="upload-title">Upload Medical Document</h1>
        <p className="upload-subtitle">
          Upload your PDF or image — we'll generate an analytics summary for you.
        </p>

        <form onSubmit={handleSubmit}>
          <div
            className={`drop-zone ${dragging ? "drop-zone--active" : ""} ${file ? "drop-zone--filled" : ""}`}
            onDrop={onDrop}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,image/jpeg,image/png"
              style={{ display: "none" }}
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
            <div className="drop-icon">📄</div>
            {file ? (
              <p className="drop-filename">{file.name}</p>
            ) : (
              <>
                <p className="drop-text">Drag & drop your file here</p>
                <p className="drop-hint">or click to browse — max 5 MB</p>
              </>
            )}
          </div>

          {status === "uploading" && (
            <div className="progress-container">
              <div className="progress-bar" style={{ width: `${progress}%` }} />
              <span className="progress-label">{progress}%</span>
            </div>
          )}

          {status === "success" && (
            <p className="upload-success">✅ Upload successful!</p>
          )}

          {error && <p className="upload-error">{error}</p>}

          <button
            type="submit"
            className="btn-primary upload-btn"
            disabled={status === "uploading" || !file}
          >
            {status === "uploading" ? "Uploading…" : "Upload & Analyse"}
          </button>
        </form>
      </div>

      {/* Uploaded Documents Section */}
      <div className="documents-section">
        <h2 className="section-title">Uploaded Documents</h2>
        
        {loadingDocs ? (
          <p className="loading-text">Loading documents...</p>
        ) : documents.length === 0 ? (
          <p className="no-documents">No documents uploaded yet. Upload one to get started!</p>
        ) : (
          <div className="documents-grid">
            {documents.map((doc) => {
              const summary = doc.summary || {};
              const riskColor = getRiskColor(summary.risk_level);
              
              return (
                <div key={doc.id} className="document-card">
                  <div className="card-header">
                    <h3 className="card-title">{doc.fileName}</h3>
                    <span className="card-date">
                      {new Date(doc.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="card-content">
                    <div className="info-row">
                      <span className="label">Patient:</span>
                      <span className="value">{summary.patient_name || "—"}</span>
                    </div>

                    <div className="info-row">
                      <span className="label">Diagnosis:</span>
                      <span className="value">{summary.diagnosis || "—"}</span>
                    </div>

                    {summary.medications && summary.medications.length > 0 && (
                      <div className="info-row">
                        <span className="label">Medications:</span>
                        <div className="medications-list">
                          {summary.medications.map((med, idx) => (
                            <span key={idx} className="med-badge">
                              {med}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {summary.notes && (
                      <div className="info-row">
                        <span className="label">Notes:</span>
                        <span className="value-small">{summary.notes}</span>
                      </div>
                    )}

                    <div className="info-row">
                      <span className="label">Risk Level:</span>
                      <span
                        className="risk-badge"
                        style={{
                          backgroundColor: riskColor,
                          color: "white",
                          padding: "4px 12px",
                          borderRadius: "20px",
                          fontSize: "0.85rem",
                          fontWeight: "bold"
                        }}
                      >
                        {summary.risk_level || "Low"}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
