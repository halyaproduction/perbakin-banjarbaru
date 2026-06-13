import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { projectId, publicAnonKey } from "../../../utils/supabase/info";
import { getSupabaseClient } from "../../../utils/supabase/client";

export interface Prestasi {
  id: string;
  namaAtlet: string;
  namaKejuaraan: string;
  tanggal: string;
  kategori: "10M Air Pistol" | "10M Air Rifle" | "OutDoor";
  peringkat: string;
  tingkat: "Lokal" | "Provinsi" | "Nasional" | "Internasional";
}

interface PrestasiContextType {
  prestasiList: Prestasi[];
  addPrestasi: (prestasi: Omit<Prestasi, "id">) => void;
  deletePrestasi: (id: string) => void;
  isLoading: boolean;
  refreshData: () => void;
}

const PrestasiContext = createContext<PrestasiContextType | undefined>(undefined);

const API_BASE = `https://${projectId}.supabase.co/functions/v1/make-server-36820f0a`;

// Setup Supabase Realtime client - using singleton
const supabase = getSupabaseClient();

export function PrestasiProvider({ children }: { children: ReactNode }) {
  const [prestasiList, setPrestasiList] = useState<Prestasi[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load data dari server saat pertama kali
  useEffect(() => {
    fetchPrestasiList();
    
    // Subscribe ke Realtime channel untuk instant sync
    const channel = supabase.channel('prestasi-changes')
      .on('broadcast', { event: 'prestasi-updated' }, () => {
        console.log('Realtime: Prestasi data changed, fetching...');
        fetchPrestasiList();
      })
      .subscribe();
    
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchPrestasiList = async () => {
    try {
      const response = await fetch(`${API_BASE}/prestasi`, {
        headers: {
          Authorization: `Bearer ${publicAnonKey}`,
        },
      });
      const result = await response.json();
      
      if (result.success && result.data) {
        setPrestasiList(result.data);
      } else {
        setPrestasiList([]);
      }
    } catch (error) {
      console.error("Error fetching prestasi data from server:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const addPrestasi = async (prestasi: Omit<Prestasi, "id">) => {
    const newPrestasi: Prestasi = {
      ...prestasi,
      id: Date.now().toString(),
    };
    
    try {
      const response = await fetch(`${API_BASE}/prestasi`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${publicAnonKey}`,
        },
        body: JSON.stringify(newPrestasi),
      });
      const result = await response.json();
      
      if (result.success) {
        setPrestasiList((prev) => [...prev, newPrestasi]);
        // Broadcast change ke semua clients
        supabase.channel('prestasi-changes').send({
          type: 'broadcast',
          event: 'prestasi-updated',
        });
      }
    } catch (error) {
      console.error("Error adding prestasi to server:", error);
    }
  };

  const deletePrestasi = async (id: string) => {
    try {
      const response = await fetch(`${API_BASE}/prestasi/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${publicAnonKey}`,
        },
      });
      const result = await response.json();
      
      if (result.success) {
        setPrestasiList((prev) => prev.filter((prestasi) => prestasi.id !== id));
        // Broadcast change ke semua clients
        supabase.channel('prestasi-changes').send({
          type: 'broadcast',
          event: 'prestasi-updated',
        });
      }
    } catch (error) {
      console.error("Error deleting prestasi from server:", error);
    }
  };

  const refreshData = () => {
    fetchPrestasiList();
  };

  return (
    <PrestasiContext.Provider value={{ prestasiList, addPrestasi, deletePrestasi, isLoading, refreshData }}>
      {children}
    </PrestasiContext.Provider>
  );
}

export function usePrestasi() {
  const context = useContext(PrestasiContext);
  if (!context) {
    throw new Error("usePrestasi must be used within PrestasiProvider");
  }
  return context;
}