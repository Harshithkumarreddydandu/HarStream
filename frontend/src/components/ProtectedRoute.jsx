import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import MainLayout from "../layouts/MainLayout";

function ProtectedRoute({ children, signInState }) {
  const { loading, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const { pathname, search, hash } = useLocation();
  const nextState = { returnTo: pathname + search + hash, ...signInState };

  if (loading) {
    return (
      <div
        style={{
          height: "100vh",
          width: "100%",
          background:
            "linear-gradient(135deg, #020617 0%, #08111F 50%, #111827 100%)",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          flexDirection: "column",
          color: "white",
        }}
      >
        <div
          style={{
            width: "60px",
            height: "60px",
            border: "4px solid rgba(255,255,255,0.15)",
            borderTop: "4px solid #E50914",
            borderRadius: "50%",
            animation: "spin 1s linear infinite",
            marginBottom: "20px",
          }}
        />

        <h4 style={{ margin: 0 }}>Loading HarStream...</h4>
        <p style={{ color: "#94A3B8", marginTop: "10px" }}>
          Preparing your entertainment experience
        </p>

        <style>
          {`
            @keyframes spin {
              from {
                transform: rotate(0deg);
              }
              to {
                transform: rotate(360deg);
              }
            }
          `}
        </style>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <MainLayout>
        <div
          style={{
            minHeight: "60vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "160px 24px",
          }}
        >
          <div style={{ maxWidth: 720, textAlign: "center", color: "#e2e8f0" }}>
            <h2 style={{ fontSize: 28, marginBottom: 8 }}>Sign in to continue</h2>
            <p style={{ color: "#94a3b8", marginBottom: 18 }}>
              This area requires an account. Sign in to access your watchlist, settings, uploads and more.
            </p>
            <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
              <button onClick={() => navigate('/login', { state: nextState })} style={{ padding: "10px 18px", borderRadius: 10, background: "#2563EB", color: "white", border: "none", fontWeight: 700 }}>Sign in</button>
              <button onClick={() => navigate('/signup', { state: nextState })} style={{ padding: "10px 18px", borderRadius: 10, background: "transparent", color: "#e2e8f0", border: "1px solid rgba(148,163,184,0.18)", fontWeight: 700 }}>Create account</button>
            </div>
          </div>
        </div>
      </MainLayout>
    );
  }

  return children;
}

export default ProtectedRoute;
