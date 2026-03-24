import { useEffect, useState } from "react";
import { api } from "../api/axios.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useNavigate } from "react-router-dom";

export const DashboardPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate(); // ✅ ADD THIS

  const [profile, setProfile] = useState(user);
  const [loading, setLoading] = useState(!user);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) {
      api
        .get("/auth/me")
        .then((res) => {
          setProfile(res.data.user);
          setLoading(false);
        })
        .catch((err) => {
          const message =
            err.response?.data?.message || "Failed to load profile.";
          setError(message);
          setLoading(false);
        });
    }
  }, [user]);

  if (loading) {
    return <div className="card">Loading dashboard...</div>;
  }

  if (error) {
    return <div className="card error">{error}</div>;
  }

  return (
    <div className="card">
      <h1>Dashboard</h1>
      <p>Welcome to your dashboard.</p>

      {/* 🔥 ADD THESE BUTTONS */}
      <div style={{ marginBottom: "1rem" }}>
        <button onClick={() => navigate("/profile/setup")}>
          Setup Profile
        </button>

        <button onClick={() => navigate("/profile/edit")} style={{ marginLeft: "10px" }}>
          Edit Profile
        </button>

        <button onClick={() => navigate("/medical/upload")} style={{ marginLeft: "10px", background: "#0ea5e9", color: "#fff" }}>
          Upload Medical PDF
        </button>

        <button onClick={() => navigate("/medical/dashboard")} style={{ marginLeft: "10px", background: "#6366f1", color: "#fff" }}>
          My Medical Records
        </button>
      </div>


      {profile && (
        <div className="profile">
          <p>
            <strong>Name:</strong> {profile.name}
          </p>
          <p>
            <strong>Email:</strong> {profile.email}
          </p>
          {profile.createdAt && (
            <p>
              <strong>Joined:</strong>{" "}
              {new Date(profile.createdAt).toLocaleString()}
            </p>
          )}
        </div>
      )}
    </div>
  );
};