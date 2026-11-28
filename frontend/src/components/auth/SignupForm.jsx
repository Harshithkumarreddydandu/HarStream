import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { toast } from "react-hot-toast";
import {
  FaUser,
  FaEnvelope,
  FaLock,
  FaSpinner,
} from "react-icons/fa";

function SignupForm() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] =
    useState("");
  const [
    confirmPassword,
    setConfirmPassword,
  ] = useState("");

  const [loading, setLoading] =
    useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !name ||
      !email ||
      !password ||
      !confirmPassword
    ) {
      toast.error(
        "Please fill all fields."
      );
      return;
    }

    if (password !== confirmPassword) {
      toast.error(
        "Passwords do not match."
      );
      return;
    }

    if (password.length < 6) {
      toast.error(
        "Password must be at least 6 characters."
      );
      return;
    }

    try {
      setLoading(true);

      await register(
        name,
        email,
        password
      );

      toast.success(
        "Account created successfully!"
      );

      navigate("/");
    } catch (error) {
      toast.error(
        error?.response?.data?.error ||
          error?.message ||
          "Registration failed"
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
        <FaUser
          style={{
            position: "absolute",
            top: "16px",
            left: "15px",
            color: "#888",
          }}
        />

        <input
          className="form-control"
          style={{
            paddingLeft: "45px",
            height: "55px",
            background:
              "rgba(255,255,255,0.08)",
            border:
              "1px solid rgba(255,255,255,0.15)",
            color: "white",
          }}
          placeholder="Full Name"
          value={name}
          onChange={(e) =>
            setName(e.target.value)
          }
        />
      </div>

      <div className="mb-3 position-relative">
        <FaEnvelope
          style={{
            position: "absolute",
            top: "16px",
            left: "15px",
            color: "#888",
          }}
        />

        <input
          className="form-control"
          style={{
            paddingLeft: "45px",
            height: "55px",
            background:
              "rgba(255,255,255,0.08)",
            border:
              "1px solid rgba(255,255,255,0.15)",
            color: "white",
          }}
          type="email"
          placeholder="Email Address"
          value={email}
          onChange={(e) =>
            setEmail(e.target.value)
          }
        />
      </div>

      <div className="mb-3 position-relative">
        <FaLock
          style={{
            position: "absolute",
            top: "16px",
            left: "15px",
            color: "#888",
          }}
        />

        <input
          className="form-control"
          style={{
            paddingLeft: "45px",
            height: "55px",
            background:
              "rgba(255,255,255,0.08)",
            border:
              "1px solid rgba(255,255,255,0.15)",
            color: "white",
          }}
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) =>
            setPassword(e.target.value)
          }
        />
      </div>

      <div className="mb-4 position-relative">
        <FaLock
          style={{
            position: "absolute",
            top: "16px",
            left: "15px",
            color: "#888",
          }}
        />

        <input
          className="form-control"
          style={{
            paddingLeft: "45px",
            height: "55px",
            background:
              "rgba(255,255,255,0.08)",
            border:
              "1px solid rgba(255,255,255,0.15)",
            color: "white",
          }}
          type="password"
          placeholder="Confirm Password"
          value={confirmPassword}
          onChange={(e) =>
            setConfirmPassword(
              e.target.value
            )
          }
        />
      </div>

      <button
        className="btn btn-danger w-100"
        style={{
          height: "55px",
          fontWeight: "700",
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
            Creating Account...
          </>
        ) : (
          "Create Account"
        )}
      </button>

      <div
        className="text-center mt-4"
        style={{ color: "#aaa" }}
      >
        Already have an account?{" "}
        <Link
          to="/login"
          style={{
            color: "#E50914",
            textDecoration: "none",
            fontWeight: "600",
          }}
        >
          Sign In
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

export default SignupForm;