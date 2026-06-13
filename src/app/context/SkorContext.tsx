import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { projectId, publicAnonKey } from "../../../utils/supabase/info";
import { getSupabaseClient } from "../../../utils/supabase/client";

export interface Skor {
  id: string;
  atletId?: string;
  namaAtlet: string;
  // Backward compatible: mendukung format lama dan baru
  kategori: "10M Air Pistol" | "10M Air Rifle" | "Air Pistol 10M" | "Air Rifle 10M" | "OutDoor";
  tanggal: string;
  seri1: number;
  seri2: number;
  seri3: number;
  seri4: number;
  seri5: number;
  seri6: number;
  total: number;
  skor: number; // Untuk backward compatibility
}

interface SkorContextType {
  skorList: Skor[];
  addSkor: (skor: Skor) => void;
  deleteSkor: (id: string) => void;
  isLoading: boolean;
  refreshData: () => void;
}

const SkorContext = createContext<SkorContextType | undefined>(undefined);

const API_BASE = `https://${projectId}.supabase.co/functions/v1/make-server-36820f0a`;

// Setup Supabase Realtime client - using singleton
const supabase = getSupabaseClient();

export function SkorProvider({ children }: { children: ReactNode }) {
  const [skorList, setSkorList] = useState<Skor[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load data dari server saat pertama kali
  useEffect(() => {
    fetchSkorList();
    
    // Subscribe ke Realtime channel untuk instant sync
    const channel = supabase.channel('skor-changes')
      .on('broadcast', { event: 'skor-updated' }, () => {
        console.log('Realtime: Skor data changed, fetching...');
        fetchSkorList();
      })
      .subscribe();
    
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchSkorList = async () => {
    try {
      const response = await fetch(`${API_BASE}/skor`, {
        headers: {
          Authorization: `Bearer ${publicAnonKey}`,
        },
      });
      const result = await response.json();
      
      if (result.success && result.data) {
        setSkorList(result.data);
      } else {
        setSkorList([]);
      }
    } catch (error) {
      console.error("Error fetching skor data from server:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const addSkor = async (skor: Skor) => {
    try {
      const response = await fetch(`${API_BASE}/skor`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${publicAnonKey}`,
        },
        body: JSON.stringify(skor),
      });
      const result = await response.json();
      
      if (result.success) {
        setSkorList([...skorList, skor]);
        // Broadcast change ke semua clients
        supabase.channel('skor-changes').send({
          type: 'broadcast',
          event: 'skor-updated',
        });
      }
    } catch (error) {
      console.error("Error adding skor to server:", error);
    }
  };

  const deleteSkor = async (id: string) => {
    try {
      const response = await fetch(`${API_BASE}/skor/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${publicAnonKey}`,
        },
      });
      const result = await response.json();
      
      if (result.success) {
        setSkorList(skorList.filter((skor) => skor.id !== id));
        // Broadcast change ke semua clients
        supabase.channel('skor-changes').send({
          type: 'broadcast',
          event: 'skor-updated',
        });
      }
    } catch (error) {
      console.error("Error deleting skor from server:", error);
    }
  };

  const refreshData = () => {
    fetchSkorList();
  };

  return (
    <SkorContext.Provider value={{ skorList, addSkor, deleteSkor, isLoading, refreshData }}>
      {children}
    </SkorContext.Provider>
  );
}

export function useSkor() {
  const context = useContext(SkorContext);
  if (context === undefined) {
    throw new Error("useSkor must be used within a SkorProvider");
  }
  return context;
}