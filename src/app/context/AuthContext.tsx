import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { getSupabaseClient } from "../../../utils/supabase/client";

export type UserRole = "admin" | "atlet" | null;

interface AuthContextType {
  role: UserRole;
  username: string;
  login: (role: UserRole, username: string, password?: string) => boolean;
  logout: () => void;
  isAuthenticated: boolean;
  isLoading: boolean;
  allowAtletEdit: boolean;
  setAllowAtletEdit: (allow: boolean) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<UserRole>(null);
  const [username, setUsername] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [allowAtletEdit, setAllowAtletEdit] = useState(false);

  // Shared broadcast channel reference
  const supabase = getSupabaseClient();
  const broadcastChannelName = "allow-atlet-edit-broadcast";

  // Load auth state from localStorage
  useEffect(() => {
    const savedRole = localStorage.getItem("userRole") as UserRole;
    const savedUsername = localStorage.getItem("username");
    const savedAllowEdit = localStorage.getItem("allowAtletEdit") === "true";
    
    if (savedRole && savedUsername) {
      setRole(savedRole);
      setUsername(savedUsername);
    }
    setAllowAtletEdit(savedAllowEdit);
    setIsLoading(false);
  }, []);

  // Save allowAtletEdit to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem("allowAtletEdit", allowAtletEdit.toString());
  }, [allowAtletEdit]);

  // ========================================
  // SUPABASE REAL-TIME BROADCAST - allowAtletEdit
  // ========================================
  // Function untuk broadcast perubahan allowAtletEdit ke semua device
  const broadcastAllowAtletEdit = async (newValue: boolean) => {
    try {
      const channel = supabase.channel(broadcastChannelName);
      await channel.send({
        type: "broadcast",
        event: "allow_atlet_edit_changed",
        payload: { allowAtletEdit: newValue },
      });
      console.log("📡 Broadcast: allowAtletEdit =", newValue);
    } catch (error) {
      console.error("❌ Error broadcasting allowAtletEdit:", error);
    }
  };

  // Wrapper function untuk setAllowAtletEdit yang juga broadcast
  const setAllowAtletEditWithBroadcast = (allow: boolean) => {
    setAllowAtletEdit(allow);
    broadcastAllowAtletEdit(allow);
  };

  // Subscribe ke broadcast channel untuk menerima update dari device lain
  useEffect(() => {
    const channel = supabase.channel(broadcastChannelName);

    channel
      .on("broadcast", { event: "allow_atlet_edit_changed" }, (payload: any) => {
        console.log("📡 Received broadcast: allowAtletEdit =", payload.payload.allowAtletEdit);
        setAllowAtletEdit(payload.payload.allowAtletEdit);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const login = (selectedRole: UserRole, enteredUsername: string, password?: string): boolean => {
    if (selectedRole === "admin") {
      // Admin harus input password "Banjarbaru"
      if (password !== "Banjarbaru") {
        return false;
      }
    }

    // Jika atlet, tidak perlu password
    setRole(selectedRole);
    setUsername(enteredUsername);
    
    // Save to localStorage
    localStorage.setItem("userRole", selectedRole);
    localStorage.setItem("username", enteredUsername);
    
    return true;
  };

  const logout = () => {
    setRole(null);
    setUsername("");
    localStorage.removeItem("userRole");
    localStorage.removeItem("username");
  };

  return (
    <AuthContext.Provider
      value={{
        role,
        username,
        login,
        logout,
        isAuthenticated: role !== null,
        isLoading,
        allowAtletEdit,
        setAllowAtletEdit: setAllowAtletEditWithBroadcast,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}