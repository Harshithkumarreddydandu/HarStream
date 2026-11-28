import { useEffect, useState } from "react";
import { AuthContext } from "./authContextInstance";
import * as authService from "../services/authService";

export { AuthContext };

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // =====================
  // Restore Session
  // =====================
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const currentUser = await authService.getCurrentUser();
        if (currentUser) {
          setUser(currentUser);
        }
      } catch (error) {
        console.error("Failed to restore session:", error);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();
  }, []);

  // =====================
  // Login
  // =====================
  const login = async (email, password) => {
    const response = await authService.login(email, password);
    if (response?.user) {
      setUser(response.user);
    }
    return response;
  };

  // =====================
  // Register
  // =====================
  const register = async (name, email, password, confirmPassword, plan, avatar) => {
    const response = await authService.register(
      name,
      email,
      password,
      confirmPassword,
      plan,
      avatar,
    );
    if (response?.user) {
      setUser(response.user);
    }
    return response;
  };

  // =====================
  // Logout
  // =====================
  const logout = () => {
    authService.logout();
    setUser(null);
  };

  const refreshSession = async () => {
    try {
      const currentUser = await authService.getCurrentUser();
      setUser(currentUser || null);
      return currentUser;
    } catch {
      setUser(null);
      return null;
    }
  };

  const value = {
    user,
    setUser,
    loading,
    login,
    register,
    logout,
    refreshSession,
    isAuthenticated: !!user,
    isAdmin: user?.role === "admin",
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}