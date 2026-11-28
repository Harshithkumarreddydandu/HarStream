import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { toast } from "react-hot-toast";
import {
  FaEnvelope,
  FaLock,
  FaSpinner,
} from "react-icons/fa";

function LoginForm() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] =
    useState("");
  const [password, setPassword] =
    useState("");
  const [loading, setLoading] =
    useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email.trim() || !password.trim()) {
      toast.error(
        "Please fill all fields."
      );
      return;
    }

    try {
      setLoading(true);

      await login(
        email.trim(),
        password
      );

      toast.success(
        "Welcome back to HarStream!"
      );

      navigate("/");
    } catch (error) {
      toast.error(
        error?.response?.data?.error ||
          error?.response?.data?.message ||
          error?.message ||
          "Login failed"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="w-100"
    >
      <div className="mb-3 position-relative">
        <FaEnvelope
          style={{
            position: "absolute",
            top: "16px",
            left: "15px",
            color: "#888",
            zIndex: 1,
          }}
        />

        <input
          className="form-control"
          type="email"
          required
          placeholder="Email Address"
          value={email}
          onChange={(e) =>
            setEmail(e.target.value)
          }
          style={{
            paddingLeft: "45px",
            height: "55px",
            background:
              "rgba(255,255,255,0.08)",
            border:
              "1px solid rgba(255,255,255,0.15)",
            color: "white",
          }}
        />
      </div>

      <div className="mb-4 position-relative">
        <FaLock
          style={{
            position: "absolute",
            top: "16px",
            left: "15px",
            color: "#888",
            zIndex: 1,
          }}
        />

        <input
          className="form-control"
          type="password"
          required
          placeholder="Password"
          value={password}
          onChange={(e) =>
            setPassword(e.target.value)
          }
          style={{
            paddingLeft: "45px",
            height: "55px",
            background:
              "rgba(255,255,255,0.08)",
            border:
              "1px solid rgba(255,255,255,0.15)",
            color: "white",
          }}
        />
      </div>

      <button
        type="submit"
        className="btn btn-danger w-100"
        style={{
          height: "55px",
          fontWeight: "700",
          fontSize: "16px",
        }}
        disabled={loading}
      >
        {loading ? (
          <>
            <FaSpinner
              className="me-2"
              style={{
                animation:
                  "spin 1s linear infinite",
              }}
            />
            Signing In...
          </>
        ) : (
          "Sign In"
        )}
      </button>

      <div
        className="text-center mt-4"
        style={{
          color: "#aaa",
        }}
      >
        Don't have an account?{" "}
        <Link
          to="/signup"
          style={{
            color: "#E50914",
            textDecoration: "none",
            fontWeight: "600",
          }}
        >
          Create Account
        </Link>
      </div>

      <style>{`
        @keyframes spin {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }

        .form-control::placeholder {
          color: #999;
        }

        .form-control:focus {
          background: rgba(255,255,255,0.1);
          color: white;
          border-color: #E50914;
          box-shadow: none;
        }
      `}</style>
    </form>
  );
}

export default LoginForm;