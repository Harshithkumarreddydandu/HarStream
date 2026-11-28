import { useMemo, useState } from "react";
import { Navigate, useLocation, useNavigate, Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { toast } from "react-hot-toast";
import {
  FaEnvelope,
  FaEye,
  FaEyeSlash,
  FaLock,
  FaSpinner,
  FaUser,
} from "react-icons/fa";

function Login({ initialMode = "login" }) {
  const navigate = useNavigate();
  const { state } = useLocation();
  let destination = "/";
  if (typeof state?.watchMovieId === "string") {
    destination = `/watch/${encodeURIComponent(state.watchMovieId)}`;
  } else if (/^[a-f0-9]{16}$/i.test(state?.watchPartyId ?? "")) {
    destination = `/watch-party?room=${state.watchPartyId}`;
  } else if (typeof state?.returnTo === "string" && /^\/(?![\\/])/.test(state.returnTo) && !state.returnTo.includes("\\")) {
    destination = state.returnTo;
  }
  const { login, register, isAuthenticated } = useAuth();
  const [mode, setMode] = useState(initialMode === "register" ? "register" : "login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState(() => {
    if (typeof window === "undefined") return "";
    return window.localStorage.getItem("rememberEmail") || "";
  });
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [remember, setRemember] = useState(() => {
    if (typeof window === "undefined") return false;
    return !!window.localStorage.getItem("rememberEmail");
  });
  const [loading, setLoading] = useState(false);

  const isRegisterMode = mode === "register";

  const passwordStrength = useMemo(() => {
    if (!password) return { score: 0, label: "", color: "#475569" };

    let score = 0;
    if (password.length >= 8) score += 1;
    if (password.length >= 12) score += 1;
    if (/[A-Z]/.test(password)) score += 1;
    if (/[0-9]/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;

    if (score <= 2) return { score: 1, label: "Weak", color: "#ef4444" };
    if (score <= 4) return { score: 2, label: "Good", color: "#f59e0b" };
    return { score: 3, label: "Strong", color: "#10b981" };
  }, [password]);

  if (isAuthenticated) {
    return <Navigate to={destination} replace />;
  }

  const validateEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  const handleSubmit = async (event) => {
    event.preventDefault();

    const trimmedEmail = email.trim();

    if (!validateEmail(trimmedEmail)) {
      toast.error("Please enter a valid email address.");
      return;
    }

    if (!password) {
      toast.error("Please enter your password.");
      return;
    }

    if (isRegisterMode) {
      if (!name.trim()) {
        toast.error("Please enter your full name.");
        return;
      }

      if (password.length < 8) {
        toast.error("Password must be at least 8 characters long.");
        return;
      }

      if (password !== confirmPassword) {
        toast.error("Passwords do not match.");
        return;
      }
    }

    try {
      setLoading(true);

      if (isRegisterMode) {
        const response = await register(
          name.trim(),
          trimmedEmail,
          password,
          confirmPassword,
        );

        if (response?.requiresVerification) {
          toast.success(response.message || "Check your email for the verification code.");
          navigate(`/verify-email?email=${encodeURIComponent(trimmedEmail)}`, { state: { ...state, previewUrl: response.previewUrl } });
          return;
        }

        toast.success("Your account is ready.");
      } else {
        const response = await login(trimmedEmail, password);

        if (response?.requiresVerification) {
          toast.error(response.error || "Please verify your email before signing in.");
          navigate(`/verify-email?email=${encodeURIComponent(trimmedEmail)}`, { state });
          return;
        }

        toast.success("Welcome back to HarStream.");
      }

      if (remember) {
        window.localStorage.setItem("rememberEmail", trimmedEmail);
      } else {
        window.localStorage.removeItem("rememberEmail");
      }

      navigate(destination, { replace: true });
    } catch (error) {
      const message = error?.response?.data?.error || error?.message || "Authentication failed.";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="hs-auth-page">
      <div className="hs-auth-bg-wrapper">
        <div className="hs-auth-backdrop-poster" />
        <div className="hs-auth-vignette" />
      </div>

      <header className="hs-auth-top-nav">
        <button type="button" className="hs-auth-brand" onClick={() => navigate("/")}>
          <img className="screen-brand__mark" src={`${import.meta.env.BASE_URL}harstream-mark.svg`} width="34" height="34" alt="" />
          <span className="hs-brand-name">HarStream</span>
        </button>

        <Link to="/" className="hs-nav-switch-btn">
          Back to home
        </Link>
      </header>

      <main className="hs-auth-container">
        <div className="hs-auth-card hs-auth-card--compact">
          <div className="hs-auth-card-header">
            <h1>{isRegisterMode ? "Create your account" : "Welcome back"}</h1>
            <p>
              {isRegisterMode
                ? "Start your HarStream experience with a secure, personalized account."
                : "Sign in to continue watching, tracking, and discovering what to enjoy next."}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="hs-auth-form">
            {isRegisterMode && (
              <div className="hs-input-field">
                <label htmlFor="full-name">FULL NAME</label>
                <div className="input-icon-wrapper">
                  <FaUser className="field-icon" />
                  <input
                    id="full-name"
                    type="text"
                    placeholder="John Doe"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    autoComplete="name"
                  />
                </div>
              </div>
            )}

            <div className="hs-input-field">
              <label htmlFor="email">EMAIL</label>
              <div className="input-icon-wrapper">
                <FaEnvelope className="field-icon" />
                <input
                  id="email"
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="hs-input-field">
              <div className="field-label-row">
                <label htmlFor="password">PASSWORD</label>
                {!isRegisterMode && (
                  <button type="button" className="forgot-link" onClick={() => navigate("/reset-password")}>
                    Forgot password?
                  </button>
                )}
              </div>

              <div className="input-icon-wrapper">
                <FaLock className="field-icon" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder={isRegisterMode ? "Create a strong password" : "Enter your password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete={isRegisterMode ? "new-password" : "current-password"}
                />
                <button
                  type="button"
                  className="eye-toggle"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((value) => !value)}
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>

              {isRegisterMode && (
                <div className="hs-input-field" style={{ marginTop: "14px" }}>
                  <label htmlFor="confirm-password">CONFIRM PASSWORD</label>
                  <div className="input-icon-wrapper">
                    <FaLock className="field-icon" />
                    <input
                      id="confirm-password"
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="Re-enter your password"
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      className="eye-toggle"
                      aria-label={showConfirmPassword ? "Hide confirmation password" : "Show confirmation password"}
                      onClick={() => setShowConfirmPassword((value) => !value)}
                    >
                      {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                    </button>
                  </div>
                </div>
              )}

              {isRegisterMode && password.length > 0 && (
                <div className="pwd-meter">
                  <div className="meter-bar-track">
                    <div
                      className="meter-bar-fill"
                      style={{ width: `${(passwordStrength.score / 3) * 100}%`, backgroundColor: passwordStrength.color }}
                    />
                  </div>
                  <span className="strength-text" style={{ color: passwordStrength.color }}>
                    {passwordStrength.label || "Password"}
                  </span>
                </div>
              )}
            </div>

            {isRegisterMode && (
              <div className="field-hint">Use 8+ characters with a letter and a number for a stronger password.</div>
            )}

            <label className="hs-checkbox-label">
              <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
              <span>Remember me on this device</span>
            </label>

            <button type="submit" className="hs-submit-btn" disabled={loading}>
              {loading ? (
                <>
                  <FaSpinner className="spin" />
                  {isRegisterMode ? "Creating account..." : "Signing in..."}
                </>
              ) : isRegisterMode ? (
                "Create account"
              ) : (
                "Sign in"
              )}
            </button>
          </form>

          <div className="hs-auth-card-footer">
            {isRegisterMode ? (
              <p>
                Already have an account? <button type="button" onClick={() => setMode("login")}>Sign in</button>
              </p>
            ) : (
              <p>
                New to HarStream? <button type="button" onClick={() => setMode("register")}>Create account</button>
              </p>
            )}
          </div>
        </div>
      </main>

      <footer className="hs-auth-footer">
        <div className="trust-badges">
          <span>STREAMING</span>
          <span className="dot">•</span>
          <span>PERSONALIZED</span>
          <span className="dot">•</span>
          <span>SECURE</span>
        </div>
        <p className="copyright">© 2026 HarStream</p>
      </footer>
    </div>
  );
}

export default Login;
