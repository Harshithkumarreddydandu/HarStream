import { useEffect, useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { setPreferredLanguage } from "../utils/language";
import MainLayout from "../layouts/MainLayout";
import { toast } from "react-hot-toast";
import {
  FaUser,
  FaShieldAlt,
  FaCreditCard,
  FaPlayCircle,
  FaBell,
  FaPalette,
  FaGlobe,
  FaLock,
  FaLaptop,
  FaDatabase,
  FaCheck,
  FaEdit,
  FaKey,
  FaEnvelope,
  FaPhone,
  FaSave,
  FaTrashAlt,
  FaSignOutAlt,
  FaSpinner,
} from "react-icons/fa";
import {
  getSettings,
  updateProfile,
  changePassword,
  requestEmailChange,
  verifyEmailChange,
  updatePhoneNumber,
  savePreferences,
  updateSubscription,
  logoutOtherSessions,
  clearWatchHistory,
  clearAiHistory,
} from "../services/authService";
import { useContext } from "react";
import { ThemeContext } from "../context/ThemeContext";

const categories = [
  { id: "account", label: "Account", icon: <FaUser /> },
  { id: "security", label: "Security", icon: <FaShieldAlt /> },
  { id: "subscription", label: "Subscription", icon: <FaCreditCard /> },
  { id: "playback", label: "Playback", icon: <FaPlayCircle /> },
  { id: "notifications", label: "Notifications", icon: <FaBell /> },
  { id: "appearance", label: "Appearance", icon: <FaPalette /> },
  { id: "language", label: "Language", icon: <FaGlobe /> },
  { id: "privacy", label: "Privacy", icon: <FaLock /> },
  { id: "devices", label: "Devices", icon: <FaLaptop /> },
  { id: "storage", label: "Data & Storage", icon: <FaDatabase /> },
];

const defaultAppearance = {
  language: "en-US",
  appearance: "dark",
  reducedAnimations: false,
  notifications: {
    newReleases: true,
    recommendations: true,
    security: true,
    marketing: false,
    watchlistUpdates: true,
  },
};

function SectionCard({ title, children, action }) {
  return (
    <div style={styles.sectionCard}>
      <div style={styles.sectionHeader}>
        <h3 style={styles.sectionTitle}>{title}</h3>
        {action}
      </div>
      {children}
    </div>
  );
}

function Settings() {
  const { user, refreshSession, loading: authLoading } = useAuth();
  const { theme, setTheme } = useContext(ThemeContext);
  const [active, setActive] = useState("account");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState({
    name: "",
    email: "",
    phoneNumber: "",
    avatar: "",
    createdAt: "",
    plan: "Basic",
  });
  const [preferences, setPreferences] = useState(defaultAppearance);
  const [subscription, setSubscription] = useState({ plan: "Basic", status: "active" });
  const [sessionData, setSessionData] = useState({ sessions: [] });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [emailForm, setEmailForm] = useState({ newEmail: "", currentPassword: "", otp: "" });
  const [emailPhase, setEmailPhase] = useState("request");
  const [phoneDraft, setPhoneDraft] = useState("");
  useEffect(() => {
    if (!user) return;

    const fetchSettings = async () => {
      try {
        setLoading(true);
        const data = await getSettings();
        const nextUser = data?.user || user;
        const nextPreferences = data?.settings?.preferences || nextUser?.preferences || defaultAppearance;
        setProfile({
          name: nextUser.name || "",
          email: nextUser.email || "",
          phoneNumber: nextUser.phoneNumber || "",
          avatar: nextUser.avatar || "cinema-lion",
          createdAt: nextUser.createdAt || "",
          plan: nextUser.subscription?.plan || nextUser.plan || "Basic",
        });
        setPreferences({
          ...defaultAppearance,
          ...nextPreferences,
          notifications: {
            ...defaultAppearance.notifications,
            ...(nextPreferences.notifications || {}),
          },
        });
        setSubscription(nextUser.subscription || data?.settings?.subscription || { plan: "Basic", status: "active" });
        setSessionData({ sessions: data?.settings?.sessions || [] });
        setPhoneDraft(nextUser.phoneNumber || "");
      } catch (error) {
        toast.error(error?.response?.data?.error || "Unable to load settings.");
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, [user]);

  if (authLoading) {
    return (
      <MainLayout>
        <div style={styles.loadingWrap}><FaSpinner style={styles.spinner} /> Loading account settings…</div>
      </MainLayout>
    );
  }

  if (!user) {
    return (
      <MainLayout>
        <div style={styles.loadingWrap}>Please sign in to manage your account settings.</div>
      </MainLayout>
    );
  }

  const savePreferencesHandler = async () => {
    try {
      setSaving(true);
      const payload = {
        language: preferences.language,
        appearance: preferences.appearance,
        autoplayNext: Boolean(preferences.autoplayNext),
        autoplayPreviews: Boolean(preferences.autoplayPreviews),
        defaultQuality: preferences.defaultQuality,
        subtitlesEnabled: Boolean(preferences.subtitlesEnabled),
        playbackSpeed: preferences.playbackSpeed,
        dataSaver: Boolean(preferences.dataSaver),
        personalizedRecommendations: Boolean(preferences.personalizedRecommendations),
        aiPersonalization: Boolean(preferences.aiPersonalization),
        reducedAnimations: Boolean(preferences.reducedAnimations),
        notifications: preferences.notifications || {},
      };
      await savePreferences(payload);
      if (preferences.appearance) {
        setTheme(preferences.appearance);
      }
      if (preferences.language) setPreferredLanguage(preferences.language);
      await refreshSession();
      toast.success("Preferences saved.");
    } catch (error) {
      toast.error(error?.response?.data?.error || "Unable to save preferences.");
    } finally {
      setSaving(false);
    }
  };

  const handleProfileSave = async () => {
    try {
      setSaving(true);
      const payload = { name: profile.name, avatar: profile.avatar, phoneNumber: profile.phoneNumber || "" };
      const response = await updateProfile(payload);
      await refreshSession();
      toast.success(response?.message || "Profile updated.");
    } catch (error) {
      toast.error(error?.response?.data?.error || "Unable to update profile.");
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async () => {
    try {
      setSaving(true);
      const response = await changePassword(passwordForm);
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      toast.success(response?.message || "Password changed successfully.");
    } catch (error) {
      toast.error(error?.response?.data?.error || "Unable to change password.");
    } finally {
      setSaving(false);
    }
  };

  const handleEmailRequest = async () => {
    try {
      setSaving(true);
      const response = await requestEmailChange({
        newEmail: emailForm.newEmail,
        currentPassword: emailForm.currentPassword,
      });
      toast.success(response?.message || "Verification code sent.");
      setEmailPhase("verify");
    } catch (error) {
      toast.error(error?.response?.data?.error || "Unable to request email change.");
    } finally {
      setSaving(false);
    }
  };

  const handleEmailVerify = async () => {
    try {
      setSaving(true);
      const response = await verifyEmailChange({
        newEmail: emailForm.newEmail,
        otp: emailForm.otp,
      });
      setEmailForm({ newEmail: "", currentPassword: "", otp: "" });
      setEmailPhase("request");
      await refreshSession();
      toast.success(response?.message || "Email updated successfully.");
    } catch (error) {
      toast.error(error?.response?.data?.error || "Unable to verify email change.");
    } finally {
      setSaving(false);
    }
  };

  const handlePhoneSave = async () => {
    try {
      setSaving(true);
      const response = await updatePhoneNumber({ phoneNumber: phoneDraft || "", remove: !phoneDraft });
      setProfile((prev) => ({ ...prev, phoneNumber: response?.user?.phoneNumber || phoneDraft }));
      await refreshSession();
      toast.success(response?.message || "Phone number updated.");
    } catch (error) {
      toast.error(error?.response?.data?.error || "Unable to update phone number.");
    } finally {
      setSaving(false);
    }
  };

  const handleSubscriptionChange = async (plan) => {
    try {
      setSaving(true);
      const response = await updateSubscription({ plan, status: "active", autoRenew: true });
      setSubscription(response?.user?.subscription || { plan, status: "active" });
      toast.success(response?.message || "Subscription updated.");
      await refreshSession();
    } catch (error) {
      toast.error(error?.response?.data?.error || "Unable to update subscription.");
    } finally {
      setSaving(false);
    }
  };

  const handleLogoutOthers = async () => {
    try {
      setSaving(true);
      const response = await logoutOtherSessions();
      toast.success(response?.message || "Other sessions signed out.");
    } catch (error) {
      toast.error(error?.response?.data?.error || "Unable to sign out all devices.");
    } finally {
      setSaving(false);
    }
  };

  const handleClearHistory = async () => {
    try {
      setSaving(true);
      const response = await clearWatchHistory();
      toast.success(response?.message || "Watch history cleared.");
    } catch (error) {
      toast.error(error?.response?.data?.error || "Unable to clear watch history.");
    } finally {
      setSaving(false);
    }
  };

  const handleClearAiHistory = async () => {
    try {
      setSaving(true);
      const response = await clearAiHistory();
      toast.success(response?.message || "AI history cleared.");
    } catch (error) {
      toast.error(error?.response?.data?.error || "Unable to clear AI history.");
    } finally {
      setSaving(false);
    }
  };

  const renderContent = () => {
    switch (active) {
      case "account":
        return (
          <>
            <SectionCard title="Profile">
              <div style={styles.profileHeader}>
                <div style={styles.avatarLarge}>{profile.name?.charAt(0)?.toUpperCase() || "H"}</div>
                <div>
                  <div style={styles.profileName}>{profile.name || "HarStream user"}</div>
                  <div style={styles.muted}>{profile.email}</div>
                </div>
              </div>
              <div style={styles.gridTwo}>
                <label style={styles.label}>Full name
                  <input value={profile.name} onChange={(e) => setProfile((prev) => ({ ...prev, name: e.target.value }))} style={styles.input} />
                </label>
                <label style={styles.label}>Avatar
                  <input value={profile.avatar} onChange={(e) => setProfile((prev) => ({ ...prev, avatar: e.target.value }))} style={styles.input} />
                </label>
                <label style={styles.label}>Email
                  <input value={profile.email} readOnly style={{ ...styles.input, background: "rgba(148,163,184,0.06)" }} />
                </label>
                <label style={styles.label}>Account creation date
                  <input value={profile.createdAt ? new Date(profile.createdAt).toLocaleDateString() : "-"} readOnly style={{ ...styles.input, background: "rgba(148,163,184,0.06)" }} />
                </label>
              </div>
              <div style={styles.actionRow}><button style={styles.primaryButton} onClick={handleProfileSave} disabled={saving}>{saving ? <FaSpinner style={styles.buttonSpinner} /> : <FaSave />} Save profile</button></div>
            </SectionCard>

            <SectionCard title="Email & phone">
              <div style={styles.gridTwo}>
                <div style={styles.inlineField}>
                  <FaEnvelope style={styles.inlineIcon} />
                  <input placeholder="new.email@domain.com" value={emailForm.newEmail} onChange={(e) => setEmailForm((prev) => ({ ...prev, newEmail: e.target.value }))} style={styles.input} />
                </div>
                <div style={styles.inlineField}>
                  <FaKey style={styles.inlineIcon} />
                  <input type="password" placeholder="Current password" value={emailForm.currentPassword} onChange={(e) => setEmailForm((prev) => ({ ...prev, currentPassword: e.target.value }))} style={styles.input} />
                </div>
                {emailPhase === "verify" && (
                  <div style={styles.inlineField}>
                    <FaCheck style={styles.inlineIcon} />
                    <input placeholder="6-digit verification code" value={emailForm.otp} onChange={(e) => setEmailForm((prev) => ({ ...prev, otp: e.target.value }))} style={styles.input} />
                  </div>
                )}
                <div style={styles.inlineField}>
                  <FaPhone style={styles.inlineIcon} />
                  <input placeholder="+91 98765 43210" value={phoneDraft} onChange={(e) => setPhoneDraft(e.target.value)} style={styles.input} />
                </div>
              </div>
              <div style={styles.actionRow}>
                {emailPhase === "request" ? (
                  <button style={styles.secondaryButton} onClick={handleEmailRequest} disabled={saving}>{saving ? <FaSpinner style={styles.buttonSpinner} /> : <FaEdit />} Change email</button>
                ) : (
                  <button style={styles.secondaryButton} onClick={handleEmailVerify} disabled={saving}>{saving ? <FaSpinner style={styles.buttonSpinner} /> : <FaCheck />} Verify email change</button>
                )}
                <button style={styles.secondaryButton} onClick={handlePhoneSave} disabled={saving}>{saving ? <FaSpinner style={styles.buttonSpinner} /> : <FaPhone />} Save phone</button>
              </div>
            </SectionCard>
          </>
        );
      case "security":
        return (
          <SectionCard title="Change password">
            <div style={styles.gridTwo}>
              <label style={styles.label}>Current password
                <input type="password" value={passwordForm.currentPassword} onChange={(e) => setPasswordForm((prev) => ({ ...prev, currentPassword: e.target.value }))} style={styles.input} />
              </label>
              <label style={styles.label}>New password
                <input type="password" value={passwordForm.newPassword} onChange={(e) => setPasswordForm((prev) => ({ ...prev, newPassword: e.target.value }))} style={styles.input} />
              </label>
              <label style={styles.label}>Confirm new password
                <input type="password" value={passwordForm.confirmPassword} onChange={(e) => setPasswordForm((prev) => ({ ...prev, confirmPassword: e.target.value }))} style={styles.input} />
              </label>
              <div style={{ ...styles.infoBox, gridColumn: "1 / -1" }}>
                Passwords must be at least 8 characters, current password is required, and other sessions can be revoked from the Devices section.
              </div>
            </div>
            <div style={styles.actionRow}><button style={styles.primaryButton} onClick={handlePasswordChange} disabled={saving}>{saving ? <FaSpinner style={styles.buttonSpinner} /> : <FaKey />} Change password</button></div>
          </SectionCard>
        );
      case "subscription":
        return (
          <SectionCard title="Subscription">
            <div style={styles.subscriptionCard}>
              <div>
                <div style={styles.muted}>Current plan</div>
                <div style={styles.subPlan}>{subscription.plan || "Basic"}</div>
              </div>
              <div>
                <div style={styles.muted}>Status</div>
                <div style={styles.subStatus}>{subscription.status || "active"}</div>
              </div>
              <div>
                <div style={styles.muted}>Billing</div>
                <div style={styles.muted}>Demo subscription state • payment integration not configured</div>
              </div>
            </div>
            <div style={styles.planGrid}>
              {['Basic', 'Standard', 'Premium 4K'].map((plan) => (
                <button key={plan} style={{ ...styles.planButton, ...(subscription.plan === plan ? styles.planButtonActive : {}) }} onClick={() => handleSubscriptionChange(plan)} disabled={saving}>
                  {plan}
                </button>
              ))}
            </div>
          </SectionCard>
        );
      case "playback":
        return (
          <SectionCard title="Playback preferences">
            <div style={styles.gridTwo}>
              <label style={styles.label}>Default video quality
                <select value={preferences.defaultQuality || "Auto"} onChange={(e) => setPreferences((prev) => ({ ...prev, defaultQuality: e.target.value }))} style={styles.input}>
                  <option>Auto</option>
                  <option>1080p</option>
                  <option>720p</option>
                  <option>480p</option>
                  <option>Data Saver</option>
                </select>
              </label>
              <label style={styles.label}>Playback speed
                <select value={preferences.playbackSpeed || "1x"} onChange={(e) => setPreferences((prev) => ({ ...prev, playbackSpeed: e.target.value }))} style={styles.input}>
                  <option>0.75x</option>
                  <option>1x</option>
                  <option>1.25x</option>
                  <option>1.5x</option>
                </select>
              </label>
              <label style={styles.label}>Subtitle default
                <select value={preferences.subtitlesEnabled ? "On" : "Off"} onChange={(e) => setPreferences((prev) => ({ ...prev, subtitlesEnabled: e.target.value === "On" }))} style={styles.input}>
                  <option>On</option>
                  <option>Off</option>
                </select>
              </label>
              <label style={styles.label}>Continue Watching behavior
                <select value={preferences.autoplayNext ? "Autoplay next" : "Manual"} onChange={(e) => setPreferences((prev) => ({ ...prev, autoplayNext: e.target.value === "Autoplay next" }))} style={styles.input}>
                  <option>Autoplay next</option>
                  <option>Manual</option>
                </select>
              </label>
            </div>
            <div style={styles.toggleGrid}>
              <ToggleRow label="Autoplay previews" checked={Boolean(preferences.autoplayPreviews)} onChange={(val) => setPreferences((prev) => ({ ...prev, autoplayPreviews: val }))} />
              <ToggleRow label="Data Saver" checked={Boolean(preferences.dataSaver)} onChange={(val) => setPreferences((prev) => ({ ...prev, dataSaver: val }))} />
            </div>
            <div style={styles.actionRow}><button style={styles.primaryButton} onClick={savePreferencesHandler} disabled={saving}>{saving ? <FaSpinner style={styles.buttonSpinner} /> : <FaSave />} Save playback settings</button></div>
          </SectionCard>
        );
      case "notifications":
        return (
          <SectionCard title="Notifications">
            <div style={styles.toggleGrid}>
              <ToggleRow label="New releases" checked={Boolean(preferences.notifications?.newReleases)} onChange={(val) => setPreferences((prev) => ({ ...prev, notifications: { ...prev.notifications, newReleases: val } }))} />
              <ToggleRow label="Recommendations" checked={Boolean(preferences.notifications?.recommendations)} onChange={(val) => setPreferences((prev) => ({ ...prev, notifications: { ...prev.notifications, recommendations: val } }))} />
              <ToggleRow label="Account/security alerts" checked={Boolean(preferences.notifications?.security)} onChange={(val) => setPreferences((prev) => ({ ...prev, notifications: { ...prev.notifications, security: val } }))} />
              <ToggleRow label="Marketing messages" checked={Boolean(preferences.notifications?.marketing)} onChange={(val) => setPreferences((prev) => ({ ...prev, notifications: { ...prev.notifications, marketing: val } }))} />
              <ToggleRow label="Watchlist updates" checked={Boolean(preferences.notifications?.watchlistUpdates)} onChange={(val) => setPreferences((prev) => ({ ...prev, notifications: { ...prev.notifications, watchlistUpdates: val } }))} />
            </div>
            <div style={styles.actionRow}><button style={styles.primaryButton} onClick={savePreferencesHandler} disabled={saving}>{saving ? <FaSpinner style={styles.buttonSpinner} /> : <FaSave />} Save notifications</button></div>
          </SectionCard>
        );
      case "appearance":
        return (
          <SectionCard title="Appearance">
            <div style={styles.gridTwo}>
              <label style={styles.label}>Theme
                <select value={preferences.appearance || theme || "dark"} onChange={(e) => { setPreferences((prev) => ({ ...prev, appearance: e.target.value })); setTheme(e.target.value); }} style={styles.input}>
                  <option value="dark">Dark</option>
                  <option value="light">Light</option>
                  <option value="system">System</option>
                </select>
              </label>
              <label style={styles.label}>App language
                <select value={preferences.language || "en-US"} onChange={(e) => setPreferences((prev) => ({ ...prev, language: e.target.value }))} style={styles.input}>
                  <option value="en-US">English (US)</option>
                  <option value="en-GB">English (UK)</option>
                  <option value="hi-IN">Hindi</option>
                  <option value="te-IN">Telugu</option>
                </select>
              </label>
            </div>
            <div style={styles.toggleGrid}>
              <ToggleRow label="Reduced animations" checked={Boolean(preferences.reducedAnimations)} onChange={(val) => setPreferences((prev) => ({ ...prev, reducedAnimations: val }))} />
            </div>
            <div style={styles.actionRow}><button style={styles.primaryButton} onClick={savePreferencesHandler} disabled={saving}>{saving ? <FaSpinner style={styles.buttonSpinner} /> : <FaSave />} Save appearance</button></div>
          </SectionCard>
        );
      case "language":
        return (
          <SectionCard title="Language">
            <div style={styles.gridTwo}>
              <label style={styles.label}>App language
                <select value={preferences.language || "en-US"} onChange={(e) => setPreferences((prev) => ({ ...prev, language: e.target.value }))} style={styles.input}>
                  <option value="en-US">English (US)</option>
                  <option value="en-GB">English (UK)</option>
                  <option value="hi-IN">Hindi</option>
                  <option value="te-IN">Telugu</option>
                </select>
              </label>
              <label style={styles.label}>Preferred movie languages
                <select value="English" style={styles.input}>
                  <option>English</option>
                  <option>Hindi</option>
                  <option>Telugu</option>
                </select>
              </label>
            </div>
            <div style={styles.actionRow}><button style={styles.primaryButton} onClick={savePreferencesHandler} disabled={saving}>{saving ? <FaSpinner style={styles.buttonSpinner} /> : <FaSave />} Save language settings</button></div>
          </SectionCard>
        );
      case "privacy":
        return (
          <SectionCard title="Privacy">
            <div style={styles.toggleGrid}>
              <ToggleRow label="Use watch history for recommendations" checked={Boolean(preferences.personalizedRecommendations)} onChange={(val) => setPreferences((prev) => ({ ...prev, personalizedRecommendations: val }))} />
              <ToggleRow label="AI personalization" checked={Boolean(preferences.aiPersonalization)} onChange={(val) => setPreferences((prev) => ({ ...prev, aiPersonalization: val }))} />
            </div>
            <div style={styles.actionRow}>
              <button style={styles.warningButton} onClick={handleClearHistory} disabled={saving}>{saving ? <FaSpinner style={styles.buttonSpinner} /> : <FaTrashAlt />} Clear watch history</button>
              <button style={styles.warningButton} onClick={handleClearAiHistory} disabled={saving}>{saving ? <FaSpinner style={styles.buttonSpinner} /> : <FaTrashAlt />} Clear AI history</button>
            </div>
            <div style={styles.actionRow}><button style={styles.primaryButton} onClick={savePreferencesHandler} disabled={saving}>{saving ? <FaSpinner style={styles.buttonSpinner} /> : <FaSave />} Save privacy settings</button></div>
          </SectionCard>
        );
      case "devices":
        return (
          <SectionCard title="Devices & sessions">
            <div style={styles.sessionList}>
              {sessionData.sessions.length ? sessionData.sessions.map((session) => (
                <div key={session.id || session.device} style={styles.sessionItem}>
                  <div>
                    <strong>{session.device || "Current device"}</strong>
                    <div style={styles.muted}>{session.browser || "Browser"}</div>
                  </div>
                  <div style={styles.muted}>{new Date(session.lastActiveAt || session.createdAt || Date.now()).toLocaleString()}</div>
                  {session.current && <span style={styles.sessionBadge}>Current</span>}
                </div>
              )) : <div style={styles.infoBox}>No active sessions tracked yet.</div>}
            </div>
            <div style={styles.actionRow}><button style={styles.secondaryButton} onClick={handleLogoutOthers} disabled={saving}>{saving ? <FaSpinner style={styles.buttonSpinner} /> : <FaSignOutAlt />} Sign out other devices</button></div>
          </SectionCard>
        );
      case "storage":
        return (
          <SectionCard title="Data & storage">
            <div style={styles.toggleGrid}>
              <ToggleRow label="Data Saver" checked={Boolean(preferences.dataSaver)} onChange={(val) => setPreferences((prev) => ({ ...prev, dataSaver: val }))} />
            </div>
            <div style={styles.actionRow}>
              <button style={styles.warningButton} onClick={handleClearHistory} disabled={saving}>{saving ? <FaSpinner style={styles.buttonSpinner} /> : <FaTrashAlt />} Clear local continue-watching data</button>
              <button style={styles.warningButton} onClick={handleClearAiHistory} disabled={saving}>{saving ? <FaSpinner style={styles.buttonSpinner} /> : <FaTrashAlt />} Clear AI history</button>
            </div>
            <div style={styles.actionRow}><button style={styles.primaryButton} onClick={savePreferencesHandler} disabled={saving}>{saving ? <FaSpinner style={styles.buttonSpinner} /> : <FaSave />} Save data settings</button></div>
          </SectionCard>
        );
      default:
        return null;
    }
  };

  return (
    <MainLayout>
      <div style={styles.page}>
        <div className="screen-settings__shell" style={styles.shell}>
          <aside className="screen-settings__sidebar" style={styles.sidebar}>
            <h1 style={styles.sidebarHeader}>Settings</h1>
            {categories.map((item) => (
              <button key={item.id} type="button" aria-pressed={active === item.id} onClick={() => setActive(item.id)} style={{ ...styles.navItem, ...(active === item.id ? styles.navItemActive : {}) }}>
                <span style={styles.navIcon}>{item.icon}</span>
                {item.label}
              </button>
            ))}
          </aside>
          <main style={styles.content}>{loading ? <div style={styles.loadingWrap}><FaSpinner style={styles.spinner} /> Loading your settings…</div> : renderContent()}</main>
        </div>
      </div>
    </MainLayout>
  );
}

function ToggleRow({ label, checked, onChange }) {
  return (
    <div style={styles.toggleRow}>
      <span>{label}</span>
      <button type="button" role="switch" aria-label={label} aria-checked={checked} onClick={() => onChange(!checked)} style={{ ...styles.toggle, ...(checked ? styles.toggleOn : {}) }}>
        <span style={{ ...styles.toggleThumb, ...(checked ? styles.toggleThumbOn : {}) }} />
      </button>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "var(--screen-bg)",
    color: "#e2e8f0",
    padding: "120px 24px 80px",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  shell: {
    maxWidth: "1250px",
    margin: "0 auto",
    display: "grid",
    gridTemplateColumns: "260px minmax(0, 1fr)",
    gap: "24px",
    background: "var(--screen-surface)",
    border: "1px solid rgba(148, 163, 184, 0.18)",
    borderRadius: "28px",
    padding: "24px",
    boxShadow: "0 30px 80px rgba(2, 6, 23, 0.65)",
  },
  sidebar: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    background: "#27211c",
    borderRadius: "22px",
    border: "1px solid rgba(148, 163, 184, 0.12)",
    padding: "16px",
  },
  sidebarHeader: {
    fontSize: "28px",
    fontWeight: 400,
    fontFamily: "Georgia, serif",
    margin: "8px 8px 14px",
    color: "#f8fafc",
  },
  navItem: {
    width: "100%",
    display: "flex",
    alignItems: "center",
    gap: "12px",
    padding: "12px 14px",
    borderRadius: "12px",
    color: "#cbd5e1",
    background: "transparent",
    border: "1px solid transparent",
    cursor: "pointer",
    textAlign: "left",
    fontSize: "14px",
    transition: "all 0.2s ease",
  },
  navItemActive: {
    background: "rgba(37, 99, 235, 0.12)",
    borderColor: "rgba(96, 165, 250, 0.35)",
    color: "#f8fafc",
  },
  navIcon: { display: "inline-flex", width: "16px" },
  content: {
    minHeight: "600px",
    display: "flex",
    flexDirection: "column",
    gap: "20px",
  },
  sectionCard: {
    background: "rgba(15, 23, 42, 0.78)",
    borderRadius: "22px",
    border: "1px solid rgba(148, 163, 184, 0.12)",
    padding: "24px",
    boxShadow: "inset 0 1px 0 rgba(255,255,255,0.02)",
  },
  sectionHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "18px",
  },
  sectionTitle: {
    margin: 0,
    fontSize: "20px",
    fontWeight: 700,
    color: "#f8fafc",
  },
  gridTwo: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: "16px",
  },
  label: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    color: "#cbd5e1",
    fontSize: "13px",
    fontWeight: 600,
  },
  input: {
    width: "100%",
    borderRadius: "12px",
    border: "1px solid rgba(148, 163, 184, 0.18)",
    background: "rgba(15, 23, 42, 0.9)",
    color: "#f8fafc",
    padding: "12px 14px",
    outline: "none",
  },
  inlineField: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    borderRadius: "12px",
    border: "1px solid rgba(148, 163, 184, 0.18)",
    padding: "0 12px",
    background: "rgba(15, 23, 42, 0.85)",
  },
  inlineIcon: { color: "#60a5fa" },
  actionRow: { display: "flex", gap: "12px", flexWrap: "wrap", marginTop: "18px" },
  primaryButton: {
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
    border: "none",
    borderRadius: "12px",
    background: "linear-gradient(135deg, #3b82f6, #8b5cf6)",
    color: "white",
    padding: "11px 16px",
    fontWeight: 700,
    cursor: "pointer",
  },
  secondaryButton: {
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
    border: "1px solid rgba(148, 163, 184, 0.18)",
    borderRadius: "12px",
    background: "rgba(15, 23, 42, 0.75)",
    color: "#f8fafc",
    padding: "11px 16px",
    fontWeight: 700,
    cursor: "pointer",
  },
  warningButton: {
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
    border: "1px solid rgba(239, 68, 68, 0.4)",
    borderRadius: "12px",
    background: "rgba(127, 29, 29, 0.3)",
    color: "#fecaca",
    padding: "11px 16px",
    fontWeight: 700,
    cursor: "pointer",
  },
  profileHeader: { display: "flex", alignItems: "center", gap: "14px", marginBottom: "18px" },
  avatarLarge: {
    width: "60px",
    height: "60px",
    borderRadius: "18px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "linear-gradient(135deg, #60a5fa, #8b5cf6)",
    fontWeight: 800,
    fontSize: "24px",
  },
  profileName: { fontSize: "20px", fontWeight: 700, color: "#f8fafc" },
  muted: { color: "#94a3b8", fontSize: "13px" },
  subscriptionCard: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "16px", marginBottom: "20px" },
  subPlan: { fontWeight: 800, fontSize: "24px", color: "#f8fafc" },
  subStatus: { fontWeight: 700, color: "#64d2ff" },
  planGrid: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "12px" },
  planButton: {
    padding: "14px 12px",
    borderRadius: "12px",
    background: "rgba(15, 23, 42, 0.75)",
    border: "1px solid rgba(148, 163, 184, 0.18)",
    color: "#f8fafc",
    cursor: "pointer",
    fontWeight: 700,
  },
  planButtonActive: { borderColor: "rgba(96,165,250,0.5)", background: "rgba(37,99,235,0.18)" },
  toggleGrid: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "12px", marginTop: "16px" },
  toggleRow: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", border: "1px solid rgba(148, 163, 184, 0.12)", borderRadius: "12px", padding: "12px 14px", background: "rgba(15, 23, 42, 0.55)" },
  toggle: { width: "44px", height: "24px", borderRadius: "999px", background: "rgba(148,163,184,0.35)", border: "none", position: "relative", cursor: "pointer", padding: 0 },
  toggleOn: { background: "rgba(34,197,94,0.5)" },
  toggleThumb: { position: "absolute", top: "3px", left: "4px", width: "18px", height: "18px", borderRadius: "50%", background: "white", transition: "all 0.2s ease" },
  toggleThumbOn: { left: "22px" },
  sessionList: { display: "grid", gap: "12px", marginBottom: "12px" },
  sessionItem: { display: "flex", justifyContent: "space-between", padding: "14px 16px", border: "1px solid rgba(148, 163, 184, 0.12)", borderRadius: "12px", background: "rgba(15, 23, 42, 0.6)", alignItems: "center" },
  sessionBadge: { background: "rgba(34,197,94,0.16)", color: "#86efac", borderRadius: "999px", padding: "4px 8px", fontSize: "12px", fontWeight: 700 },
  infoBox: { background: "rgba(59,130,246,0.08)", border: "1px solid rgba(96,165,250,0.2)", color: "#dbeafe", borderRadius: "12px", padding: "12px 14px", fontSize: "13px" },
  loadingWrap: { display: "flex", alignItems: "center", justifyContent: "center", gap: "12px", minHeight: "60vh", color: "#cbd5e1", fontWeight: 600 },
  spinner: { animation: "spin 1s linear infinite" },
  buttonSpinner: { animation: "spin 1s linear infinite" },
};

export default Settings;
