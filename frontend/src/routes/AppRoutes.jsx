import { lazy, Suspense } from "react";
import { Provider } from "react-redux";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { store } from "../store/store";
import { AuthProvider } from "../context/AuthContext";
import ThemeProvider from "../context/ThemeContext";

const App = lazy(() => import("../App"));
const Demo = lazy(() => import("../pages/Demo"));

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Suspense fallback={<p className="text-light p-4" role="status">Loading HarStream…</p>}>
        <Routes>
          <Route path="/demo" element={<Demo />} />
          <Route path="*" element={(
            <Provider store={store}>
              <ThemeProvider>
                <AuthProvider>
                  <App />
                </AuthProvider>
              </ThemeProvider>
            </Provider>
          )} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
