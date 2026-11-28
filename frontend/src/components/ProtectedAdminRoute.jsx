import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { FaSpinner } from "react-icons/fa";

function ProtectedAdminRoute({ children }) {
  const { pathname, search, hash } = useLocation();
  const {
    loading,
    isAuthenticated,
    isAdmin,
  } = useAuth();

  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#08111F",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          color: "white",
          flexDirection: "column",
          gap: "20px",
        }}
      >
        <FaSpinner
          size={40}
          style={{
            animation: "spin 1s linear infinite",
          }}
        />

        <h4>Checking permissions...</h4>

        <style>{`
          @keyframes spin {
            from {
              transform: rotate(0deg);
            }
            to {
              transform: rotate(360deg);
            }
          }
        `}</style>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        state={{ returnTo: pathname + search + hash }}
        replace
      />
    );
  }

  if (!isAdmin) {
    return (
      <Navigate
        to="/"
        replace
      />
    );
  }

  return children;
}

export default ProtectedAdminRoute;