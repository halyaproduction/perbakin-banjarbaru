import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { projectId, publicAnonKey } from "../../../utils/supabase/info";
import { getSupabaseClient } from "../../../utils/supabase/client";

export interface Atlet {
  id: string;
  nama: string;
  tempatLahir: string;
  tanggalLahir: string;
  jenisKelamin: "Laki-laki" | "Perempuan";
  alamat: string;
  telepon: string;
  email: string;
  tanggalDaftar?: string; // Tanggal pendaftaran atlet (YYYY-MM-DD)
  statusPekerjaan: "Sekolah" | "Bekerja" | "Tidak Bekerja";
  namaInstansi: string; // Nama Sekolah/Instansi/Perusahaan
}

interface AtletContextType {
  atletList: Atlet[];
  setAtletList: (atlet: Atlet[]) => void;
  addAtlet: (atlet: Atlet) => void;
  updateAtlet: (id: string, atlet: Atlet) => void;
  deleteAtlet: (id: string) => void;
  isLoading: boolean;
  refreshData: () => void;
}

const AtletContext = createContext<AtletContextType | undefined>(undefined);

const API_BASE = `https://${projectId}.supabase.co/functions/v1/make-server-36820f0a`;

// Setup Supabase Realtime client - using singleton
const supabase = getSupabaseClient();

export function AtletProvider({ children }: { children: ReactNode }) {
  const [atletList, setAtletList] = useState<Atlet[]>(defaultAtletList);
  const [isLoading, setIsLoading] = useState(true);

  // Load data dari server saat pertama kali
  useEffect(() => {
    fetchAtletList();
    
    // Subscribe ke Realtime channel untuk instant sync
    const channel = supabase.channel('atlet-changes')
      .on('broadcast', { event: 'atlet-updated' }, () => {
        console.log('Realtime: Atlet data changed, fetching...');
        fetchAtletList();
      })
      .subscribe();
    
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchAtletList = async () => {
    try {
      if (!isLoading) setIsLoading(true);
      const response = await fetch(`${API_BASE}/atlet`, {
        headers: {
          Authorization: `Bearer ${publicAnonKey}`,
        },
      });
      const result = await response.json();
      
      if (result.success && result.data && result.data.length > 0) {
        setAtletList(result.data);
      } else {
        // Jika belum ada data di server, gunakan default dan upload ke server
        setAtletList(defaultAtletList);
        // Upload default data ke server
        for (const atlet of defaultAtletList) {
          await fetch(`${API_BASE}/atlet`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${publicAnonKey}`,
            },
            body: JSON.stringify(atlet),
          });
        }
      }
    } catch (error) {
      console.error("Error fetching atlet data from server:", error);
      setAtletList(defaultAtletList);
    } finally {
      setIsLoading(false);
    }
  };

  const addAtlet = async (atlet: Atlet) => {
    try {
      const response = await fetch(`${API_BASE}/atlet`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${publicAnonKey}`,
        },
        body: JSON.stringify(atlet),
      });
      const result = await response.json();
      
      if (result.success) {
        setAtletList([...atletList, atlet]);
        // Broadcast change ke semua clients
        supabase.channel('atlet-changes').send({
          type: 'broadcast',
          event: 'atlet-updated',
        });
      }
    } catch (error) {
      console.error("Error adding atlet to server:", error);
    }
  };

  const updateAtlet = async (id: string, updatedAtlet: Atlet) => {
    try {
      const response = await fetch(`${API_BASE}/atlet/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${publicAnonKey}`,
        },
        body: JSON.stringify(updatedAtlet),
      });
      const result = await response.json();
      
      if (result.success) {
        setAtletList(atletList.map(atlet => 
          atlet.id === id ? updatedAtlet : atlet
        ));
        // Broadcast change ke semua clients
        supabase.channel('atlet-changes').send({
          type: 'broadcast',
          event: 'atlet-updated',
        });
      }
    } catch (error) {
      console.error("Error updating atlet on server:", error);
    }
  };

  const deleteAtlet = async (id: string) => {
    try {
      const response = await fetch(`${API_BASE}/atlet/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${publicAnonKey}`,
        },
      });
      const result = await response.json();
      
      if (result.success) {
        setAtletList(atletList.filter(atlet => atlet.id !== id));
        // Broadcast change ke semua clients
        supabase.channel('atlet-changes').send({
          type: 'broadcast',
          event: 'atlet-updated',
        });
      }
    } catch (error) {
      console.error("Error deleting atlet from server:", error);
    }
  };

  const refreshData = () => {
    fetchAtletList();
  };

  return (
    <AtletContext.Provider value={{ atletList, setAtletList, addAtlet, updateAtlet, deleteAtlet, isLoading, refreshData }}>
      {children}
    </AtletContext.Provider>
  );
}

export function useAtlet() {
  const context = useContext(AtletContext);
  if (context === undefined) {
    throw new Error("useAtlet must be used within an AtletProvider");
  }
  return context;
}

// Data default/dummy
const defaultAtletList: Atlet[] = [
  {
    id: "1",
    nama: "Ahmad Fauzi",
    tempatLahir: "Banjarbaru",
    tanggalLahir: "2000-01-15",
    jenisKelamin: "Laki-laki",
    alamat: "Jl. Merdeka No. 123, Banjarbaru",
    telepon: "081234567890",
    email: "ahmadfauzi@example.com",
    tanggalDaftar: "2024-01-10", // Terdaftar Januari 2024
    statusPekerjaan: "Sekolah",
    namaInstansi: "SMK Negeri 1 Banjarbaru",
  },
  {
    id: "2",
    nama: "Siti Nurhaliza",
    tempatLahir: "Banjarmasin",
    tanggalLahir: "1998-03-22",
    jenisKelamin: "Perempuan",
    alamat: "Jl. Jenderal Sudirman No. 456, Banjarmasin",
    telepon: "081234567891",
    email: "sitinurhaliza@example.com",
    tanggalDaftar: "2024-02-15", // Terdaftar Februari 2024
    statusPekerjaan: "Bekerja",
    namaInstansi: "PT. Indocement Karya Prima",
  },
  {
    id: "3",
    nama: "Budi Santoso",
    tempatLahir: "Banjarbaru",
    tanggalLahir: "1995-07-10",
    jenisKelamin: "Laki-laki",
    alamat: "Jl. Ahmad Yani No. 789, Banjarbaru",
    telepon: "081234567892",
    email: "budisantoso@example.com",
    tanggalDaftar: "2025-11-20", // Terdaftar November 2025
    statusPekerjaan: "Tidak Bekerja",
    namaInstansi: "-",
  },
  {
    id: "4",
    nama: "Rina Wati",
    tempatLahir: "Martapura",
    tanggalLahir: "2002-11-05",
    jenisKelamin: "Perempuan",
    alamat: "Jl. Pangeran Antasari No. 321, Martapura",
    telepon: "081234567893",
    email: "rinawati@example.com",
    tanggalDaftar: "2026-01-05", // Terdaftar Januari 2026
    statusPekerjaan: "Sekolah",
    namaInstansi: "SMA Negeri 1 Martapura",
  },
];