import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { projectId, publicAnonKey } from "../../../utils/supabase/info";
import { getSupabaseClient } from "../../../utils/supabase/client";

export interface Kejuaraan {
  id: string;
  namaKejuaraan: string;
  tanggalMulai: string;
  tanggalSelesai: string;
  lokasi: string;
  tingkat: "Lokal" | "Provinsi" | "Nasional" | "Internasional";
}

interface KejuaraanContextType {
  kejuaraanList: Kejuaraan[];
  addKejuaraan: (kejuaraan: Omit<Kejuaraan, "id">) => void;
  deleteKejuaraan: (id: string) => void;
  isLoading: boolean;
  refreshData: () => void;
}

const KejuaraanContext = createContext<KejuaraanContextType | undefined>(undefined);

const API_BASE = `https://${projectId}.supabase.co/functions/v1/make-server-36820f0a`;

// Setup Supabase Realtime client - using singleton
const supabase = getSupabaseClient();

export function KejuaraanProvider({ children }: { children: ReactNode }) {
  const [kejuaraanList, setKejuaraanList] = useState<Kejuaraan[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load data dari server saat pertama kali
  useEffect(() => {
    fetchKejuaraanList();
    
    // Subscribe ke Realtime channel untuk instant sync
    const channel = supabase.channel('kejuaraan-changes')
      .on('broadcast', { event: 'kejuaraan-updated' }, () => {
        console.log('Realtime: Kejuaraan data changed, fetching...');
        fetchKejuaraanList();
      })
      .subscribe();
    
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchKejuaraanList = async () => {
    try {
      const response = await fetch(`${API_BASE}/kejuaraan`, {
        headers: {
          Authorization: `Bearer ${publicAnonKey}`,
        },
      });
      const result = await response.json();
      
      if (result.success && result.data) {
        setKejuaraanList(result.data);
      } else {
        setKejuaraanList([]);
      }
    } catch (error) {
      console.error("Error fetching kejuaraan data from server:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const addKejuaraan = async (kejuaraan: Omit<Kejuaraan, "id">) => {
    const newKejuaraan: Kejuaraan = {
      ...kejuaraan,
      id: Date.now().toString(),
    };
    
    try {
      const response = await fetch(`${API_BASE}/kejuaraan`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${publicAnonKey}`,
        },
        body: JSON.stringify(newKejuaraan),
      });
      const result = await response.json();
      
      if (result.success) {
        setKejuaraanList((prev) => [...prev, newKejuaraan]);
        // Broadcast change ke semua clients
        supabase.channel('kejuaraan-changes').send({
          type: 'broadcast',
          event: 'kejuaraan-updated',
        });
      }
    } catch (error) {
      console.error("Error adding kejuaraan to server:", error);
    }
  };

  const deleteKejuaraan = async (id: string) => {
    try {
      const response = await fetch(`${API_BASE}/kejuaraan/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${publicAnonKey}`,
        },
      });
      const result = await response.json();
      
      if (result.success) {
        setKejuaraanList((prev) => prev.filter((kejuaraan) => kejuaraan.id !== id));
        // Broadcast change ke semua clients
        supabase.channel('kejuaraan-changes').send({
          type: 'broadcast',
          event: 'kejuaraan-updated',
        });
      }
    } catch (error) {
      console.error("Error deleting kejuaraan from server:", error);
    }
  };

  const refreshData = () => {
    fetchKejuaraanList();
  };

  return (
    <KejuaraanContext.Provider value={{ kejuaraanList, addKejuaraan, deleteKejuaraan, isLoading, refreshData }}>
      {children}
    </KejuaraanContext.Provider>
  );
}

export function useKejuaraan() {
  const context = useContext(KejuaraanContext);
  if (!context) {
    throw new Error("useKejuaraan must be used within KejuaraanProvider");
  }
  return context;
}