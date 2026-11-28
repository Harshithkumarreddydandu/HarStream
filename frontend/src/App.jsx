import { lazy, Suspense, useEffect } from "react";
import {
  Routes,
  Route,
  Navigate,
  useSearchParams,
  useLocation,
} from "react-router-dom";

import { Toaster } from "react-hot-toast";
import HarAIButton from "./components/HarAIButton";
import ProtectedRoute from "./components/ProtectedRoute";
import ProtectedAdminRoute from "./components/ProtectedAdminRoute";
import { useAuth } from "./hooks/useAuth";

// Eagerly loaded — needed immediately on first render
import { BrandRevealPreview } from "./intro/BrandReveal.jsx";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Register from "./pages/Register";
import VerifyEmail from "./pages/VerifyEmail";
import ResetPassword from "./pages/ResetPassword";
import NotFound from "./pages/NotFound";

// Lazy loaded — only bundled when user navigates to these routes
const Movies = lazy(() => import("./pages/Movies"));
const MovieDetails = lazy(() => import("./pages/MovieDetails"));
const Watch = lazy(() => import("./pages/Watch"));
const WatchWindow = lazy(() => import("./pages/WatchWindow"));
const WatchParty = lazy(() => import("./pages/WatchParty"));
const Admin = lazy(() => import("./pages/Admin"));
const AIRecommendation = lazy(() => import("./pages/AIRecommendation"));
const Profile = lazy(() => import("./pages/Profile"));
const Settings = lazy(() => import("./pages/Settings"));
const MyList = lazy(() => import("./pages/MyList"));
const History = lazy(() => import("./pages/History"));
const Upload = lazy(() => import("./pages/Upload"));

// Minimal spinner shown while lazy chunks load
function PageLoader() {
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#08111F",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <div
        style={{
          width: "48px",
          height: "48px",
          border: "5px solid #1E293B",
          borderTop: "5px solid #2563EB",
          borderRadius: "50%",
          animation: "spin 0.9s linear infinite",
        }}
      />
      <style>{`@keyframes spin { from { transform:rotate(0deg); } to { transform:rotate(360deg); } }`}</style>
    </div>
  );
}

function WatchPartyRoute() {
  const [params] = useSearchParams();
  const room = params.get("room");
  const signInState = /^[a-f0-9]{16}$/i.test(room ?? "") ? { watchPartyId: room } : undefined;
  return (
    <ProtectedRoute signInState={signInState}>
      <WatchParty />
    </ProtectedRoute>
  );
}



function App() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const reducedMotion = Boolean(user?.preferences?.reducedAnimations);
  useEffect(() => {
    document.documentElement.toggleAttribute("data-hs-reduced-motion", reducedMotion);
    return () => document.documentElement.removeAttribute("data-hs-reduced-motion");
  }, [reducedMotion]);

  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: "#111827",
            color: "white",
            border: "1px solid #1E293B",
          },
        }}
      />

      {!/^\/(?:watch(?:-party)?(?:\/|$)|ai(?:\/|$)|demo(?:\/|$)|intro(?:\/|$))/.test(pathname) && <HarAIButton key={user?.id || "guest"} />}
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/intro" element={<BrandRevealPreview />} />
          <Route path="/movies" element={<Movies />} />
          <Route path="/watch-window" element={<WatchWindow />} />
          <Route path="/watch-party" element={<WatchPartyRoute />} />
          <Route path="/movie/:id" element={<MovieDetails />} />
          <Route path="/ai" element={<AIRecommendation />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/register" element={<Register />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          <Route
            path="/my-list"
            element={
              <ProtectedRoute>
                <MyList />
              </ProtectedRoute>
            }
          />

          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />

          <Route
            path="/settings"
            element={
              <ProtectedRoute>
                <Settings />
              </ProtectedRoute>
            }
          />

          <Route
            path="/history"
            element={
              <ProtectedRoute>
                <History />
              </ProtectedRoute>
            }
          />

          <Route
            path="/upload"
            element={
              <ProtectedAdminRoute>
                <Upload />
              </ProtectedAdminRoute>
            }
          />

          <Route
            path="/watch/:id"
            element={
              <ProtectedRoute>
                <Watch />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <ProtectedAdminRoute>
                <Admin />
              </ProtectedAdminRoute>
            }
          />

          <Route path="/home" element={<Navigate to="/" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </>
  );
}

export default App;
