import { useEffect, useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { Navigate, Link, useNavigate } from "react-router-dom";
import { getWatchlist, getWatchHistory } from "../services/videoService";
import {
  FaPlay, FaArrowLeft, FaFilm, FaClock,
  FaSignOutAlt, FaUserShield, FaBookmark, FaHistory,
  FaTrophy, FaFire, FaChartLine
} from "react-icons/fa";
import { toast } from "react-hot-toast";
import MainLayout from "../layouts/MainLayout";

/* ─── Stat Card ──────────────────────────────────── */
function StatCard({ icon, value, label, color, gradient, delay = 0 }) {
  return (
    <div
      style={{
        background: "rgba(10, 22, 40, 0.65)",
        backdropFilter: "blur(20px)",
        border: "1px solid rgba(255,255,255,0.07)",
        borderRadius: "20px",
        padding: "28px 24px",
        display: "flex",
        flexDirection: "column",
        gap: "10px",
        transition: "all 0.3s ease",
        animation: `fadeInUp 0.6s ease ${delay}s both`,
        cursor: "default",
        position: "relative",
        overflow: "hidden",
      }}
      onMouseEnter={e => {
        e.currentTarget.style.transform = "translateY(-4px)";
        e.currentTarget.style.borderColor = color + "40";
        e.currentTarget.style.boxShadow = `0 16px 40px ${color}22`;
      }}
      onMouseLeave={e => {
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.borderColor = "rgba(255,255,255,0.07)";
        e.currentTarget.style.boxShadow = "none";
      }}
    >
      {/* Glow bg accent */}
      <div style={{
        position: "absolute", top: -30, right: -30,
        width: "100px", height: "100px",
        borderRadius: "50%",
        background: gradient,
        opacity: 0.12, filter: "blur(24px)",
        pointerEvents: "none",
      }} />

      <div style={{
        width: "46px", height: "46px", borderRadius: "14px",
        background: gradient,
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: "18px", color: "white",
        boxShadow: `0 6px 20px ${color}40`,
      }}>
        {icon}
      </div>
      <div>
        <div style={{ fontSize: "30px", fontWeight: 900, color: "white", lineHeight: 1 }}>
          {value}
        </div>
        <div style={{ fontSize: "13px", color: "#64748B", marginTop: "5px", fontWeight: 500 }}>
          {label}
        </div>
      </div>
    </div>
  );
}

/* ─── History / Watchlist Item ───────────────────── */
function MediaItem({ item, showProgress = false }) {
  const poster = item.poster_path
    ? `https://image.tmdb.org/t/p/w185${item.poster_path}`
    : item.poster || null;

  const progress = item.progressPercent || 0;

  return (
    <div style={{
      display: "flex", alignItems: "center", gap: "14px",
      padding: "12px 16px",
      background: "rgba(255,255,255,0.03)",
      border: "1px solid rgba(255,255,255,0.06)",
      borderRadius: "14px",
      transition: "all 0.25s ease",
    }}
    onMouseEnter={e => {
      e.currentTarget.style.background = "rgba(255,255,255,0.06)";
      e.currentTarget.style.borderColor = "rgba(255,255,255,0.12)";
    }}
    onMouseLeave={e => {
      e.currentTarget.style.background = "rgba(255,255,255,0.03)";
      e.currentTarget.style.borderColor = "rgba(255,255,255,0.06)";
    }}>
      {/* Poster / fallback */}
      <div style={{
        width: "44px", height: "60px", borderRadius: "8px", flexShrink: 0,
        background: poster ? `url(${poster}) center/cover` : "linear-gradient(135deg, rgba(37,99,235,0.4), rgba(139,92,246,0.4))",
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        {!poster && <FaFilm color="rgba(255,255,255,0.5)" size={18} />}
      </div>

      {/* Info */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontWeight: 700, fontSize: "14px", color: "white",
          whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
        }}>
          {item.title}
        </div>
        {item.year && (
          <div style={{ fontSize: "12px", color: "#64748B", marginTop: "2px" }}>{item.year}</div>
        )}
        {showProgress && progress > 0 && (
          <div style={{ marginTop: "8px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
              <span style={{ fontSize: "11px", color: "#64748B" }}>Progress</span>
              <span style={{ fontSize: "11px", color: "#94A3B8", fontWeight: 600 }}>{Math.round(progress)}%</span>
            </div>
            <div style={{ height: "3px", background: "rgba(255,255,255,0.08)", borderRadius: "4px" }}>
              <div style={{
                height: "100%",
                width: `${Math.min(100, progress)}%`,
                background: progress >= 90
                  ? "linear-gradient(90deg, #10B981, #34D399)"
                  : "linear-gradient(90deg, #2563EB, #8B5CF6)",
                borderRadius: "4px",
                transition: "width 0.5s ease",
              }} />
            </div>
          </div>
        )}
      </div>

      {/* Watch button */}
      <Link
        to={item.movieId ? `/watch/${item.movieId}` : `/movie/${item.id}`}
        style={{
          width: "34px", height: "34px",
          borderRadius: "10px",
          background: "rgba(37,99,235,0.15)",
          border: "1px solid rgba(37,99,235,0.3)",
          display: "flex", alignItems: "center", justifyContent: "center",
          color: "#60A5FA", fontSize: "12px", flexShrink: 0,
          transition: "all 0.2s ease",
        }}
        onMouseEnter={e => {
          e.currentTarget.style.background = "rgba(37,99,235,0.3)";
          e.currentTarget.style.transform = "scale(1.1)";
        }}
        onMouseLeave={e => {
          e.currentTarget.style.background = "rgba(37,99,235,0.15)";
          e.currentTarget.style.transform = "scale(1)";
        }}
      >
        <FaPlay />
      </Link>
    </div>
  );
}

/* ─── Profile Page ───────────────────────────────── */
function Profile() {
  const { user, logout, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [watchlist, setWatchlist] = useState([]);
  const [history, setHistory]     = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    if (!user) return;
    const loadProfileData = async () => {
      try {
        setLoadingData(true);
        const listData    = await getWatchlist();
        const historyData = await getWatchHistory();
        setWatchlist(listData    || []);
        setHistory(historyData   || []);
      } catch (err) {
        console.error(err);
        toast.error("Failed to load profile details");
      } finally {
        setLoadingData(false);
      }
    };
    loadProfileData();
  }, [user]);

  if (authLoading) {
    return (
      <div style={{
        minHeight: "100vh", display: "flex", alignItems: "center",
        justifyContent: "center", background: "#020810", flexDirection: "column", gap: "16px",
      }}>
        <div style={{
          width: "56px", height: "56px", borderRadius: "50%",
          border: "3px solid rgba(37,99,235,0.2)",
          borderTop: "3px solid #2563EB",
          animation: "spin 0.9s linear infinite",
        }} />
        <p style={{ color: "#64748B", fontSize: "14px" }}>Loading your session…</p>
        <style>{`@keyframes spin { 100% { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  const handleLogout = () => {
    logout();
    toast.success("Signed out successfully 👋");
    navigate("/");
  };

  const totalWatchTime  = history.reduce((acc, i) => acc + (i.watchedSeconds || 0), 0);
  const totalHours      = Math.floor(totalWatchTime / 3600);
  const totalMinutes    = Math.floor((totalWatchTime % 3600) / 60);
  const completedMovies = history.filter(i => (i.progressPercent || 0) >= 90).length;
  const avatarLetter    = user.name ? user.name.charAt(0).toUpperCase() : user.email.charAt(0).toUpperCase();

  const tabs = [
    { id: "overview",  label: "Overview",  icon: <FaChartLine /> },
    { id: "watchlist", label: "My List",   icon: <FaBookmark /> },
    { id: "history",   label: "History",   icon: <FaHistory /> },
  ];

  return (
    <MainLayout>
      <div style={{
        minHeight: "100vh",
        background: "linear-gradient(180deg, #020810 0%, #040D1F 50%, #020810 100%)",
        color: "white",
        padding: "120px 40px 80px",
        fontFamily: "'Outfit', sans-serif",
      }}>
        <div style={{ maxWidth: "1100px", margin: "0 auto" }}>

          {/* ── Back button ── */}
          <button
            onClick={() => navigate(-1)}
            style={{
              display: "flex", alignItems: "center", gap: "8px",
              padding: "10px 18px",
              background: "rgba(255,255,255,0.05)",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: "12px",
              color: "#94A3B8", fontSize: "14px", cursor: "pointer",
              marginBottom: "32px", fontFamily: "inherit", fontWeight: 600,
              transition: "all 0.2s ease",
            }}
            onMouseEnter={e => e.currentTarget.style.color = "white"}
            onMouseLeave={e => e.currentTarget.style.color = "#94A3B8"}
          >
            <FaArrowLeft /> Back
          </button>

          {/* ─────────────────────────────────────
              User Header Card
              ───────────────────────────────────── */}
          <div style={{
            background: "rgba(10, 22, 40, 0.7)",
            backdropFilter: "blur(24px)",
            border: "1px solid rgba(255,255,255,0.07)",
            borderRadius: "26px",
            padding: "36px",
            marginBottom: "32px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "24px",
            animation: "fadeInUp 0.6s ease both",
            position: "relative",
            overflow: "hidden",
          }}>
            {/* Bg glow accent */}
            <div style={{
              position: "absolute", top: -60, left: "30%",
              width: "400px", height: "200px", borderRadius: "50%",
              background: "radial-gradient(circle, rgba(37,99,235,0.12) 0%, transparent 70%)",
              filter: "blur(40px)", pointerEvents: "none",
            }} />

            {/* Avatar + Info */}
            <div style={{ display: "flex", alignItems: "center", gap: "24px" }}>
              {/* Avatar */}
              <div style={{ position: "relative" }}>
                <div style={{
                  width: "88px", height: "88px",
                  borderRadius: "50%",
                  padding: "3px",
                  background: "linear-gradient(135deg, #2563EB, #8B5CF6, #EF4444)",
                  animation: "rotateBorder 5s linear infinite",
                }}>
                  <div style={{
                    width: "100%", height: "100%",
                    borderRadius: "50%",
                    background: "linear-gradient(145deg, #0F1E35, #0A1628)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: "34px", fontWeight: 900,
                    color: "white",
                    fontFamily: "'Space Grotesk', sans-serif",
                    border: "2px solid rgba(5,11,22,0.8)",
                  }}>
                    {avatarLetter}
                  </div>
                </div>

                {/* Online dot */}
                <div style={{
                  position: "absolute", bottom: "5px", right: "3px",
                  width: "14px", height: "14px",
                  borderRadius: "50%",
                  background: "#10B981",
                  border: "2.5px solid #020810",
                  boxShadow: "0 0 10px rgba(16,185,129,0.6)",
                }} />
              </div>

              {/* Name + role */}
              <div>
                <h2 style={{ fontSize: "26px", fontWeight: 900, color: "white", margin: "0 0 4px" }}>
                  {user.name || "HarStream User"}
                </h2>
                <p style={{ color: "#64748B", fontSize: "14px", margin: "0 0 10px" }}>
                  {user.email}
                </p>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  <span style={{
                    padding: "4px 14px", borderRadius: "20px", fontSize: "12px", fontWeight: 700,
                    background: user.role === "admin"
                      ? "rgba(239,68,68,0.15)" : "rgba(37,99,235,0.15)",
                    color: user.role === "admin" ? "#EF4444" : "#60A5FA",
                    border: `1px solid ${user.role === "admin" ? "rgba(239,68,68,0.3)" : "rgba(37,99,235,0.3)"}`,
                    letterSpacing: "0.08em", textTransform: "uppercase",
                  }}>
                    {user.role === "admin" ? "⚡ Admin" : "✦ Member"}
                  </span>
                  <span style={{
                    padding: "4px 14px", borderRadius: "20px", fontSize: "12px", fontWeight: 700,
                    background: "rgba(16,185,129,0.12)", color: "#10B981",
                    border: "1px solid rgba(16,185,129,0.25)",
                  }}>
                    ● Active
                  </span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
              {user.role === "admin" && (
                <Link
                  to="/admin"
                  style={{
                    display: "flex", alignItems: "center", gap: "8px",
                    padding: "12px 22px",
                    background: "linear-gradient(135deg, #EF4444, #B91C1C)",
                    borderRadius: "14px", color: "white",
                    fontWeight: 700, fontSize: "14px", textDecoration: "none",
                    boxShadow: "0 6px 24px rgba(239,68,68,0.35)",
                    transition: "all 0.3s ease",
                  }}
                  onMouseEnter={e => e.currentTarget.style.transform = "translateY(-2px)"}
                  onMouseLeave={e => e.currentTarget.style.transform = "translateY(0)"}
                >
                  <FaUserShield /> Admin Panel
                </Link>
              )}
              <button
                onClick={handleLogout}
                style={{
                  display: "flex", alignItems: "center", gap: "8px",
                  padding: "12px 22px",
                  background: "rgba(255,255,255,0.05)",
                  border: "1px solid rgba(255,255,255,0.12)",
                  borderRadius: "14px", color: "#CBD5E1",
                  fontWeight: 700, fontSize: "14px",
                  cursor: "pointer", fontFamily: "inherit",
                  transition: "all 0.3s ease",
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.background = "rgba(239,68,68,0.1)";
                  e.currentTarget.style.borderColor = "rgba(239,68,68,0.3)";
                  e.currentTarget.style.color = "#EF4444";
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.background = "rgba(255,255,255,0.05)";
                  e.currentTarget.style.borderColor = "rgba(255,255,255,0.12)";
                  e.currentTarget.style.color = "#CBD5E1";
                }}
              >
                <FaSignOutAlt /> Sign Out
              </button>
            </div>
          </div>

          {/* ─────────────────────────────────────
              Stats Grid
              ───────────────────────────────────── */}
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "16px",
            marginBottom: "32px",
          }}>
            <StatCard
              icon={<FaBookmark />}
              value={watchlist.length}
              label="Saved to Library"
              color="#2563EB"
              gradient="linear-gradient(135deg, #2563EB, #1D4ED8)"
              delay={0.1}
            />
            <StatCard
              icon={<FaClock />}
              value={totalHours > 0 ? `${totalHours}h ${totalMinutes}m` : `${totalMinutes}m`}
              label="Total Watch Time"
              color="#8B5CF6"
              gradient="linear-gradient(135deg, #8B5CF6, #7C3AED)"
              delay={0.2}
            />
            <StatCard
              icon={<FaTrophy />}
              value={completedMovies}
              label="Films Completed"
              color="#F59E0B"
              gradient="linear-gradient(135deg, #F59E0B, #D97706)"
              delay={0.3}
            />
            <StatCard
              icon={<FaFire />}
              value={history.length}
              label="Watch History"
              color="#EF4444"
              gradient="linear-gradient(135deg, #EF4444, #DC2626)"
              delay={0.4}
            />
          </div>

          {/* ─────────────────────────────────────
              Tabs
              ───────────────────────────────────── */}
          <div style={{ marginBottom: "24px" }}>
            <div style={{
              display: "flex",
              background: "rgba(255,255,255,0.03)",
              borderRadius: "16px",
              padding: "5px",
              border: "1px solid rgba(255,255,255,0.06)",
              gap: "4px",
              width: "fit-content",
            }}>
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    display: "flex", alignItems: "center", gap: "7px",
                    padding: "10px 20px",
                    borderRadius: "12px", border: "none",
                    background: activeTab === tab.id
                      ? "linear-gradient(135deg, rgba(37,99,235,0.3), rgba(139,92,246,0.25))"
                      : "transparent",
                    color: activeTab === tab.id ? "white" : "#64748B",
                    fontWeight: 700, fontSize: "13px", cursor: "pointer",
                    fontFamily: "inherit",
                    transition: "all 0.25s ease",
                    borderColor: activeTab === tab.id ? "rgba(37,99,235,0.3)" : "transparent",
                    boxShadow: activeTab === tab.id ? "0 4px 16px rgba(37,99,235,0.2)" : "none",
                  }}
                >
                  {tab.icon} {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* ─────────────────────────────────────
              Tab Content
              ───────────────────────────────────── */}
          <div style={{
            background: "rgba(10, 22, 40, 0.6)",
            backdropFilter: "blur(20px)",
            border: "1px solid rgba(255,255,255,0.06)",
            borderRadius: "24px",
            padding: "32px",
            minHeight: "300px",
            animation: "fadeIn 0.4s ease both",
          }}>

            {loadingData ? (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "240px", gap: "16px" }}>
                <div style={{
                  width: "48px", height: "48px", borderRadius: "50%",
                  border: "3px solid rgba(37,99,235,0.2)",
                  borderTop: "3px solid #2563EB",
                  animation: "spin 0.9s linear infinite",
                }} />
                <p style={{ color: "#64748B", fontSize: "14px" }}>Loading your profile data…</p>
              </div>
            ) : (
              <>
                {/* OVERVIEW TAB */}
                {activeTab === "overview" && (
                  <div>
                    <h3 style={{ fontSize: "18px", fontWeight: 800, color: "white", marginBottom: "20px" }}>
                      📊 Your Activity Overview
                    </h3>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
                      <div style={{
                        background: "rgba(37,99,235,0.08)",
                        border: "1px solid rgba(37,99,235,0.15)",
                        borderRadius: "16px", padding: "20px",
                      }}>
                        <h4 style={{ color: "#60A5FA", marginBottom: "12px", fontSize: "14px", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                          🎬 Recent Activity
                        </h4>
                        {history.slice(0, 4).length > 0 ? (
                          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                            {history.slice(0, 4).map((item, i) => (
                              <div key={i} style={{ display: "flex", alignItems: "center", gap: "10px", padding: "8px 0", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                                <div style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#2563EB", flexShrink: 0 }} />
                                <span style={{ fontSize: "13px", color: "#CBD5E1" }}>
                                  {item.title}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p style={{ color: "#334155", fontSize: "13px" }}>No recent activity yet.</p>
                        )}
                      </div>

                      <div style={{
                        background: "rgba(139,92,246,0.08)",
                        border: "1px solid rgba(139,92,246,0.15)",
                        borderRadius: "16px", padding: "20px",
                      }}>
                        <h4 style={{ color: "#A78BFA", marginBottom: "12px", fontSize: "14px", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                          📋 My List
                        </h4>
                        {watchlist.slice(0, 4).length > 0 ? (
                          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                            {watchlist.slice(0, 4).map((item, i) => (
                              <div key={i} style={{ display: "flex", alignItems: "center", gap: "10px", padding: "8px 0", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                                <div style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#8B5CF6", flexShrink: 0 }} />
                                <span style={{ fontSize: "13px", color: "#CBD5E1" }}>
                                  {item.title}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p style={{ color: "#334155", fontSize: "13px" }}>Your list is empty. Browse and add movies!</p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* WATCHLIST TAB */}
                {activeTab === "watchlist" && (
                  <div>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px" }}>
                      <h3 style={{ fontSize: "18px", fontWeight: 800, color: "white", margin: 0 }}>
                        📚 My Library ({watchlist.length})
                      </h3>
                      <Link to="/my-list" style={{
                        padding: "8px 16px", borderRadius: "10px",
                        background: "rgba(37,99,235,0.15)",
                        border: "1px solid rgba(37,99,235,0.3)",
                        color: "#60A5FA", fontSize: "13px", fontWeight: 600,
                        textDecoration: "none",
                      }}>
                        View All →
                      </Link>
                    </div>
                    {watchlist.length === 0 ? (
                      <div style={{ textAlign: "center", padding: "60px 0" }}>
                        <FaBookmark size={40} color="#334155" />
                        <p style={{ color: "#334155", marginTop: "16px", fontSize: "15px" }}>
                          Your library is empty.<br />Start browsing and save movies!
                        </p>
                        <Link to="/" style={{
                          display: "inline-block", marginTop: "16px", padding: "10px 22px",
                          background: "linear-gradient(135deg, #2563EB, #8B5CF6)",
                          borderRadius: "12px", color: "white", fontWeight: 700,
                          fontSize: "14px", textDecoration: "none",
                        }}>
                          Browse Movies
                        </Link>
                      </div>
                    ) : (
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "10px" }}>
                        {watchlist.map((item, i) => (
                          <MediaItem key={i} item={item} />
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* HISTORY TAB */}
                {activeTab === "history" && (
                  <div>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px" }}>
                      <h3 style={{ fontSize: "18px", fontWeight: 800, color: "white", margin: 0 }}>
                        🕒 Watch History ({history.length})
                      </h3>
                      <Link to="/history" style={{
                        padding: "8px 16px", borderRadius: "10px",
                        background: "rgba(139,92,246,0.15)",
                        border: "1px solid rgba(139,92,246,0.3)",
                        color: "#A78BFA", fontSize: "13px", fontWeight: 600,
                        textDecoration: "none",
                      }}>
                        Full History →
                      </Link>
                    </div>
                    {history.length === 0 ? (
                      <div style={{ textAlign: "center", padding: "60px 0" }}>
                        <FaHistory size={40} color="#334155" />
                        <p style={{ color: "#334155", marginTop: "16px", fontSize: "15px" }}>
                          No watch history yet.<br />Start streaming to track your progress!
                        </p>
                      </div>
                    ) : (
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "10px" }}>
                        {history.slice(0, 20).map((item, i) => (
                          <MediaItem key={i} item={item} showProgress />
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        <style>{`
          @keyframes spin { 100% { transform: rotate(360deg); } }
          @keyframes fadeInUp {
            from { opacity: 0; transform: translateY(24px); }
            to   { opacity: 1; transform: translateY(0); }
          }
          @keyframes fadeIn {
            from { opacity: 0; }
            to   { opacity: 1; }
          }
          @keyframes rotateBorder {
            from { filter: hue-rotate(0deg); }
            to   { filter: hue-rotate(360deg); }
          }
        `}</style>
      </div>
    </MainLayout>
  );
}

export default Profile;