import { createContext, useContext, useEffect, useState } from "react";
import {
  fetchProfile,
  loginUser,
  logoutUser,
  registerUser,
} from "../api/auth";
import { getStoredTokens, setStoredTokens } from "../api/axios";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("shesafe_user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);
  const [sosModalOpen, setSosModalOpen] = useState(false);

  const persistUser = (userData) => {
    setUser(userData);
    if (userData) {
      localStorage.setItem("shesafe_user", JSON.stringify(userData));
    } else {
      localStorage.removeItem("shesafe_user");
    }
  };

  const refreshProfile = async () => {
    const tokens = getStoredTokens();
    if (!tokens?.access) {
      persistUser(null);
      setLoading(false);
      return null;
    }
    try {
      const res = await fetchProfile();
      persistUser(res.data);
      return res.data;
    } catch {
      setStoredTokens(null);
      persistUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshProfile();
    const handleSessionExpired = () => persistUser(null);
    window.addEventListener("shesafe:session-expired", handleSessionExpired);
    return () => {
      window.removeEventListener("shesafe:session-expired", handleSessionExpired);
    };
  }, []);

  const login = async (credentials) => {
    const res = await loginUser(credentials);
    setStoredTokens(res.data.tokens);
    persistUser(res.data.user);
    return res.data.user;
  };

  const register = async (payload) => {
    const res = await registerUser(payload);
    setStoredTokens(res.data.tokens);
    persistUser(res.data.user);
    return res.data.user;
  };

  const logout = async () => {
    const tokens = getStoredTokens();
    try {
      if (tokens?.refresh) await logoutUser(tokens.refresh);
    } catch {
      // Ignore blacklist failure during logout cleanup
    } finally {
      setStoredTokens(null);
      persistUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser: persistUser,
        loading,
        login,
        register,
        logout,
        refreshProfile,
        sosModalOpen,
        setSosModalOpen,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}