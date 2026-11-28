import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-hot-toast";
import { FaEnvelope, FaShieldAlt, FaSpinner } from "react-icons/fa";
import { sendOtp, verifyOtp } from "../services/authService";

function VerifyEmail() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [searchParams] = useSearchParams();
  const initialEmail = useMemo(() => searchParams.get("email") || "", [searchParams]);

  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [previewUrl, setPreviewUrl] = useState(state?.previewUrl || "");

  useEffect(() => {
    if (!cooldown) return;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const validateEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  const handleSendOtp = async () => {
    if (!validateEmail(email.trim())) {
      toast.error("Please enter a valid email address.");
      return;
    }

    try {
      setLoading(true);
      const data = await sendOtp(email.trim(), "signup", "");
      setCooldown(30);
      if (data?.previewUrl) setPreviewUrl(data.previewUrl);
      toast.success("A new verification code has been sent to your email.");
    } catch (error) {
      toast.error(error?.response?.data?.error || "Unable to send verification code.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (event) => {
    event.preventDefault();

    if (!validateEmail(email.trim())) {
      toast.error("Please enter a valid email address.");
      return;
    }

    if (!otp.trim() || otp.trim().length !== 6) {
      toast.error("Please enter the 6-digit verification code.");
      return;
    }

    try {
      setLoading(true);
      await verifyOtp(email.trim(), otp.trim(), "signup", "");
      toast.success("Your email has been verified successfully.");
      navigate("/login", { state });
    } catch (error) {
      toast.error(error?.response?.data?.error || "Verification failed.");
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
        maxWidth: "480px",
        background: "rgba(15, 23, 42, 0.82)",
        border: "1px solid rgba(148, 163, 184, 0.2)",
        borderRadius: "24px",
        boxShadow: "0 30px 80px rgba(15, 23, 42, 0.55)",
        padding: "28px"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "12px" }}>
          <img className="screen-brand__mark" src={`${import.meta.env.BASE_URL}harstream-mark.svg`} width="42" height="42" alt="" />
          <div>
            <div style={{ fontSize: "11px", letterSpacing: "0.18em", color: "#38bdf8", textTransform: "uppercase", fontWeight: 700 }}>HarStream</div>
            <div style={{ fontSize: "18px", fontWeight: 800 }}>Verify your email</div>
          </div>
        </div>

        <p style={{ color: "#cbd5e1", marginBottom: "24px", lineHeight: 1.7 }}>
          Enter the 6-digit code we sent to your email so your account can be activated.
        </p>

        <form onSubmit={handleVerify}>
          <div style={{ marginBottom: "18px" }}>
            <label htmlFor="verify-email-address" style={{ display: "block", marginBottom: "8px", color: "#cbd5e1", fontWeight: 600 }}>Email address</label>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", border: "1px solid rgba(148, 163, 184, 0.2)", borderRadius: "12px", padding: "12px 14px", background: "rgba(15, 23, 42, 0.7)" }}>
              <FaEnvelope color="#7dd3fc" />
              <input
                type="email"
                id="verify-email-address"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@example.com"
                style={{ flex: 1, background: "transparent", border: "none", color: "white", outline: "none" }}
              />
            </div>
          </div>

          <div style={{ marginBottom: "20px" }}>
            <label htmlFor="verify-email-code" style={{ display: "block", marginBottom: "8px", color: "#cbd5e1", fontWeight: 600 }}>Verification code</label>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", border: "1px solid rgba(148, 163, 184, 0.2)", borderRadius: "12px", padding: "12px 14px", background: "rgba(15, 23, 42, 0.7)" }}>
              <FaShieldAlt color="#a78bfa" />
              <input
                type="text"
                id="verify-email-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={otp}
                onChange={(event) => setOtp(event.target.value.replace(/\D/g, ""))}
                placeholder="123456"
                style={{ flex: 1, background: "transparent", border: "none", color: "white", outline: "none", letterSpacing: "0.2em" }}
              />
            </div>
          </div>

          <button type="submit" disabled={loading} style={{ width: "100%", padding: "14px 18px", borderRadius: "12px", border: "none", background: "linear-gradient(135deg, #00f0ff, #6366f1)", color: "#020617", fontWeight: 800, cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.8 : 1 }}>
            {loading ? <><FaSpinner style={{ animation: "spin 1s linear infinite" }} /> Verifying...</> : "Verify Email"}
          </button>
        </form>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "20px", gap: "12px", flexWrap: "wrap" }}>
          <button type="button" onClick={handleSendOtp} disabled={loading || cooldown > 0} style={{ background: "transparent", border: "1px solid rgba(148, 163, 184, 0.3)", color: "#cbd5e1", borderRadius: "10px", padding: "10px 12px", cursor: loading || cooldown > 0 ? "not-allowed" : "pointer" }}>
            {cooldown > 0 ? `Resend Code (${cooldown}s)` : "Resend Code"}
          </button>
          <button type="button" onClick={() => navigate("/login", { state })} style={{ background: "transparent", border: "none", color: "#7dd3fc", cursor: "pointer" }}>
            Back to login
          </button>
        </div>
        {previewUrl && (
          <div style={{ marginTop: 12 }}>
            <a href={previewUrl} target="_blank" rel="noreferrer" style={{ color: "#7dd3fc" }}>Open development inbox</a>
          </div>
        )}
      </div>
    </div>
  );
}

export default VerifyEmail;
