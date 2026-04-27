import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import axios from "axios";
import { API_BASE } from "@/config";

interface User {
  id: string;
  email: string;
  full_name?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  role: string | null;
  profile: { 
    full_name: string; 
    avatar_url: string | null; 
    banner_url: string | null;
    department: string | null;
    job_title: string | null;
    location: string | null;
    bio: string | null;
    phone: string | null;
  } | null;
  loading: boolean;
  login: (token: string, user: User) => void;
  signOut: () => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null, token: null, role: null, profile: null, loading: true, login: () => {}, signOut: () => {}, refreshProfile: async () => {},
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem("redbot_token"));
  const [role, setRole] = useState<string | null>(null);
  const [profile, setProfile] = useState<AuthContextType["profile"]>(null);
  const [loading, setLoading] = useState(true);

  const fetchUserData = async (authToken: string) => {
    try {
      const res = await axios.get(`${API_BASE}/users/me`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      setUser({ id: res.data.id, email: res.data.email });
      setRole(res.data.role || null);
      setProfile({
        full_name: res.data.full_name,
        avatar_url: res.data.avatar_url,
        banner_url: res.data.banner_url,
        department: res.data.department,
        job_title: res.data.job_title,
        location: res.data.location,
        bio: res.data.bio,
        phone: res.data.phone
      });
    } catch (err) {
      console.error("Auth verification failed", err);
      signOut();
    } finally {
      setLoading(false);
    }
  };

  const refreshProfile = async () => {
    if (token) {
      await fetchUserData(token);
    }
  };

  useEffect(() => {
    if (token) {
      fetchUserData(token);
    } else {
      setLoading(false);
    }
  }, [token]);

  const login = (newToken: string, newUser: any) => {
    localStorage.setItem("redbot_token", newToken);
    setToken(newToken);
    setUser(newUser);
    if (newUser.role) {
      setRole(newUser.role);
    }
    if (newUser.full_name) {
      setProfile({
        full_name: newUser.full_name,
        avatar_url: newUser.avatar_url || null,
        banner_url: newUser.banner_url || null,
        department: newUser.department || null,
        job_title: newUser.job_title || null,
        location: newUser.location || null,
        bio: newUser.bio || null,
        phone: newUser.phone || null
      });
    }
  };

  const signOut = () => {
    localStorage.removeItem("redbot_token");
    setToken(null);
    setUser(null);
    setRole(null);
    setProfile(null);
    setLoading(false);
  };

  return (
    <AuthContext.Provider value={{ user, token, role, profile, loading, login, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
