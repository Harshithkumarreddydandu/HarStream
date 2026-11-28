import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { FaEnvelope, FaLock, FaShieldAlt, FaSpinner } from "react-icons/fa";
import { forgotPassword, resetPassword } from "../services/authService";

function ResetPassword() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [previewUrl, setPreviewUrl] = useState("");

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const validateEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  const handleSendCode = async () => {
    if (!validateEmail(email.trim())) {
      toast.error("Please enter a valid email address.");
      return;
    }

    try {
      setLoading(true);
      const data = await forgotPassword(email.trim());
      setOtpSent(true);
      setCooldown(30);
      if (data?.previewUrl) setPreviewUrl(data.previewUrl);
      toast.success("If an account exists, a reset code has been sent.");
    } catch (error) {
      toast.error(error?.response?.data?.error || "Unable to send reset code.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    if (!validateEmail(email.trim())) {
      toast.error("Please enter a valid email address.");
      return;
    }

    if (!otp.trim() || otp.trim().length !== 6) {
      toast.error("Please enter the 6-digit reset code.");
      return;
    }

    if (password.length < 8) {
      toast.error("New password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);
      await resetPassword(email.trim(), otp.trim(), password, confirmPassword);
      toast.success("Password updated successfully. Please log in again.");
      navigate("/login");
    } catch (error) {
      toast.error(error?.response?.data?.error || "Password reset failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(135deg, #020617 0%, #08111F 40%, #111827 100%)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "32px 16px",
      color: "white"
    }}>
      <div style={{
        width: "100%",
        maxWidth: "520px",
        background: "rgba(15, 23, 42, 0.82)",
        border: "1px solid rgba(148, 163, 184, 0.2)",
        borderRadius: "24px",
        padding: "28px"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "16px" }}>
          <div style={{ width: "42px", height: "42px", borderRadius: "12px", background: "linear-gradient(135deg, #00f0ff, #6366f1)", display: "flex", alignItems: "center", justifyContent: "center", color: "#020617", fontWeight: 900 }}>HS</div>
          <div>
            <div style={{ fontSize: "11px", letterSpacing: "0.18em", color: "#38bdf8", textTransform: "uppercase", fontWeight: 700 }}>HarStream</div>
            <div style={{ fontSize: "18px", fontWeight: 800 }}>Reset your password</div>
          </div>
        </div>

        {previewUrl && (
          <div style={{ marginTop: 12 }}>
            <div style={{ color: "#94a3b8", fontSize: 13 }}>Development preview:</div>
            <a href={previewUrl} target="_blank" rel="noreferrer" style={{ color: "#7dd3fc" }}>{previewUrl}</a>
          </div>
        )}

        <div style={{ marginBottom: "18px" }}>
          <label style={{ display: "block", marginBottom: "8px", color: "#cbd5e1", fontWeight: 600 }}>Email address</label>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", border: "1px solid rgba(148, 163, 184, 0.2)", borderRadius: "12px", padding: "12px 14px", background: "rgba(15, 23, 42, 0.7)" }}>
            <FaEnvelope color="#7dd3fc" />
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} style={{ flex: 1, background: "transparent", border: "none", color: "white", outline: "none" }} placeholder="name@example.com" />
          </div>
        </div>

        <button type="button" onClick={handleSendCode} disabled={loading || cooldown > 0} style={{ width: "100%", padding: "12px 16px", borderRadius: "12px", border: "1px solid rgba(148, 163, 184, 0.3)", background: "rgba(15, 23, 42, 0.7)", color: "white", fontWeight: 700, cursor: loading || cooldown > 0 ? "not-allowed" : "pointer" }}>
          {loading ? <><FaSpinner style={{ animation: "spin 1s linear infinite", marginRight: 8 }} /> Sending...</> : cooldown > 0 ? `Send reset code (${cooldown}s)` : "Send reset code"}
        </button>

        {otpSent && (
          <>
            <div style={{ marginTop: "20px", marginBottom: "18px" }}>
              <label style={{ display: "block", marginBottom: "8px", color: "#cbd5e1", fontWeight: 600 }}>Reset code</label>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", border: "1px solid rgba(148, 163, 184, 0.2)", borderRadius: "12px", padding: "12px 14px", background: "rgba(15, 23, 42, 0.7)" }}>
                <FaShieldAlt color="#a78bfa" />
                <input type="text" maxLength={6} value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, ""))} style={{ flex: 1, background: "transparent", border: "none", color: "white", outline: "none", letterSpacing: "0.2em" }} placeholder="123456" />
              </div>
            </div>

            <div style={{ marginBottom: "18px" }}>
              <label style={{ display: "block", marginBottom: "8px", color: "#cbd5e1", fontWeight: 600 }}>New password</label>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", border: "1px solid rgba(148, 163, 184, 0.2)", borderRadius: "12px", padding: "12px 14px", background: "rgba(15, 23, 42, 0.7)" }}>
                <FaLock color="#7dd3fc" />
                <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} style={{ flex: 1, background: "transparent", border: "none", color: "white", outline: "none" }} placeholder="Enter a new password" />
              </div>
            </div>

            <div style={{ marginBottom: "20px" }}>
              <label style={{ display: "block", marginBottom: "8px", color: "#cbd5e1", fontWeight: 600 }}>Confirm new password</label>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", border: "1px solid rgba(148, 163, 184, 0.2)", borderRadius: "12px", padding: "12px 14px", background: "rgba(15, 23, 42, 0.7)" }}>
                <FaLock color="#7dd3fc" />
                <input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} style={{ flex: 1, background: "transparent", border: "none", color: "white", outline: "none" }} placeholder="Re-enter your new password" />
              </div>
            </div>

            <button type="button" onClick={handleReset} disabled={loading} style={{ width: "100%", padding: "14px 18px", borderRadius: "12px", border: "none", background: "linear-gradient(135deg, #00f0ff, #6366f1)", color: "#020617", fontWeight: 800, cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.8 : 1 }}>
              {loading ? <><FaSpinner style={{ animation: "spin 1s linear infinite" }} /> Updating...</> : "Update password"}
            </button>
          </>
        )}

        <div style={{ marginTop: "18px", textAlign: "center" }}>
          <button type="button" onClick={() => navigate("/login")} style={{ background: "transparent", border: "none", color: "#7dd3fc", cursor: "pointer" }}>Back to login</button>
        </div>
      </div>
    </div>
  );
}

export default ResetPassword;
