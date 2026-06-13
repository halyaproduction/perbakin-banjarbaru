import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { projectId, publicAnonKey } from "../../../utils/supabase/info";
import { getSupabaseClient } from "../../../utils/supabase/client";
import { toast } from "sonner";

export interface Absensi {
  id: string;
  namaAtlet: string;
  tanggal: string;
  waktu: string;
  status: "Hadir" | "Izin" | "Sakit" | "Alpha";
  keterangan: string;
  kategori: "10M Air Pistol" | "10M Air Rifle" | "OutDoor";
}

interface AbsensiContextType {
  absensiList: Absensi[];
  setAbsensiList: (absensi: Absensi[]) => void;
  addAbsensi: (absensi: Absensi) => void;
  updateAbsensi: (id: string, absensi: Absensi) => void;
  deleteAbsensi: (id: string) => void;
  isLoading: boolean;
  refreshData: () => void;
  generateAutoAlpha: (mode?: "today" | "yesterday") => Promise<{ success: boolean; message: string; count: number }>;
  autoAlphaEnabled: boolean;
  setAutoAlphaEnabled: (enabled: boolean) => void;
  gpsValidationEnabled: boolean;
  setGpsValidationEnabled: (enabled: boolean) => void;
}

const AbsensiContext = createContext<AbsensiContextType | undefined>(undefined);

const API_BASE = `https://${projectId}.supabase.co/functions/v1/make-server-36820f0a`;

// Setup Supabase Realtime client - using singleton
const supabase = getSupabaseClient();

export function AbsensiProvider({ children }: { children: ReactNode }) {
  const [absensiList, setAbsensiList] = useState<Absensi[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  // Load Auto-Alpha status dari localStorage
  const [autoAlphaEnabled, setAutoAlphaEnabledState] = useState(() => {
    const saved = localStorage.getItem("autoAlphaEnabled");
    return saved === null ? true : saved === "true"; // Default: true (ON)
  });

  // Load GPS Validation status dari localStorage
  const [gpsValidationEnabled, setGpsValidationEnabledState] = useState(() => {
    const saved = localStorage.getItem("gpsValidationEnabled");
    return saved === null ? true : saved === "true"; // Default: true (ON)
  });

  // Fungsi untuk update Auto-Alpha status dengan localStorage sync + Realtime Broadcast
  const setAutoAlphaEnabled = async (enabled: boolean) => {
    setAutoAlphaEnabledState(enabled);
    localStorage.setItem("autoAlphaEnabled", String(enabled));
    console.log(`🔧 Auto-Alpha ${enabled ? "ENABLED ✅" : "DISABLED ❌"}`);
    
    // 🚀 BROADCAST ke semua device lain
    await supabase.channel('auto-alpha-toggle').send({
      type: 'broadcast',
      event: 'auto-alpha-status-changed',
      payload: { enabled }
    });
  };

  // Fungsi untuk update GPS Validation status dengan localStorage sync + Realtime Broadcast
  const setGpsValidationEnabled = async (enabled: boolean) => {
    setGpsValidationEnabledState(enabled);
    localStorage.setItem("gpsValidationEnabled", String(enabled));
    console.log(`🔧 GPS Validation ${enabled ? "ENABLED ✅" : "DISABLED ❌"}`);
    
    // 🚀 BROADCAST ke semua device lain
    await supabase.channel('gps-validation-toggle').send({
      type: 'broadcast',
      event: 'gps-validation-status-changed',
      payload: { enabled }
    });
  };

  // Load data dari server saat pertama kali
  useEffect(() => {
    console.log('AbsensiProvider mounted');
    fetchAbsensiList();
    
    // Subscribe ke Realtime channel untuk instant sync absensi data
    const absensiChannel = supabase.channel('absensi-changes')
      .on('broadcast', { event: 'absensi-updated' }, () => {
        console.log('Realtime: Absensi data changed, fetching...');
        fetchAbsensiList();
      })
      .subscribe();
    
    // 🆕 Subscribe ke Realtime channel untuk Auto-Alpha Toggle sync
    const autoAlphaChannel = supabase.channel('auto-alpha-toggle')
      .on('broadcast', { event: 'auto-alpha-status-changed' }, (payload) => {
        const { enabled } = payload.payload;
        console.log(`🔔 Realtime: Auto-Alpha status changed to ${enabled ? 'ON ✅' : 'OFF ❌'}`);
        setAutoAlphaEnabledState(enabled);
        localStorage.setItem("autoAlphaEnabled", String(enabled));
        
        // 🎉 Toast notification untuk perubahan realtime
        toast.success(
          `Auto-Alpha ${enabled ? 'Diaktifkan' : 'Dinonaktifkan'}`,
          {
            description: enabled 
              ? '✅ Sistem akan otomatis generate Alpha (Senin, Rabu, Jumat)'
              : '❌ Auto-generate Alpha dimatikan untuk semua device',
            duration: 4000,
          }
        );
      })
      .subscribe();
    
    // 🆕 Subscribe ke Realtime channel untuk GPS Validation Toggle sync
    const gpsValidationChannel = supabase.channel('gps-validation-toggle')
      .on('broadcast', { event: 'gps-validation-status-changed' }, (payload) => {
        const { enabled } = payload.payload;
        console.log(`🔔 Realtime: GPS Validation status changed to ${enabled ? 'ON ✅' : 'OFF ❌'}`);
        setGpsValidationEnabledState(enabled);
        localStorage.setItem("gpsValidationEnabled", String(enabled));
        
        // 🎉 Toast notification untuk perubahan realtime
        toast.success(
          `GPS Validation ${enabled ? 'Diaktifkan' : 'Dinonaktifkan'}`,
          {
            description: enabled 
              ? '✅ Sistem akan memvalidasi lokasi GPS saat absensi'
              : '❌ Validasi lokasi GPS dimatikan untuk semua device',
            duration: 4000,
          }
        );
      })
      .subscribe();
    
    return () => {
      supabase.removeChannel(absensiChannel);
      supabase.removeChannel(autoAlphaChannel);
      supabase.removeChannel(gpsValidationChannel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchAbsensiList = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(`${API_BASE}/absensi`, {
        headers: {
          Authorization: `Bearer ${publicAnonKey}`,
        },
      });
      const result = await response.json();
      
      if (result.success && result.data) {
        // 🔒 Filter out blacklisted Alpha records
        const filteredData = result.data.filter((absensi: Absensi) => {
          if (absensi.status === "Alpha") {
            const deletedAlphaKey = `deleted-alpha-${absensi.namaAtlet}-${absensi.tanggal}`;
            const isBlacklisted = localStorage.getItem(deletedAlphaKey);
            if (isBlacklisted) {
              console.log(`⏭️ Skipping blacklisted Alpha: ${absensi.namaAtlet} pada ${absensi.tanggal}`);
              return false; // Skip this record
            }
          }
          return true; // Include this record
        });
        
        setAbsensiList(filteredData);
      } else {
        setAbsensiList([]);
      }
    } catch (error) {
      console.error("Error fetching absensi:", error);
      setAbsensiList([]);
    } finally {
      setIsLoading(false);
    }
  };

  const refreshData = () => {
    fetchAbsensiList();
  };

  const addAbsensi = async (absensi: Absensi) => {
    try {
      const response = await fetch(`${API_BASE}/absensi`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${publicAnonKey}`,
        },
        body: JSON.stringify(absensi),
      });

      if (response.ok) {
        // Broadcast event untuk sync dengan device lain
        await supabase.channel('absensi-changes').send({
          type: 'broadcast',
          event: 'absensi-updated',
          payload: {}
        });
        
        await fetchAbsensiList();
      }
    } catch (error) {
      console.error("Error adding absensi:", error);
    }
  };

  const updateAbsensi = async (id: string, absensi: Absensi) => {
    try {
      const response = await fetch(`${API_BASE}/absensi/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${publicAnonKey}`,
        },
        body: JSON.stringify(absensi),
      });

      if (response.ok) {
        // Broadcast event untuk sync dengan device lain
        await supabase.channel('absensi-changes').send({
          type: 'broadcast',
          event: 'absensi-updated',
          payload: {}
        });
        
        await fetchAbsensiList();
      }
    } catch (error) {
      console.error("Error updating absensi:", error);
    }
  };

  const deleteAbsensi = async (id: string) => {
    try {
      // 🔒 Track deleted record untuk mencegah auto-generate ulang
      const deletedRecord = absensiList.find(a => a.id === id);
      if (deletedRecord && deletedRecord.status === "Alpha") {
        // Simpan ke localStorage untuk blacklist
        const deletedAlphaKey = `deleted-alpha-${deletedRecord.namaAtlet}-${deletedRecord.tanggal}`;
        localStorage.setItem(deletedAlphaKey, JSON.stringify({
          namaAtlet: deletedRecord.namaAtlet,
          tanggal: deletedRecord.tanggal,
          deletedAt: new Date().toISOString(),
          deletedBy: "admin"
        }));
        console.log(`🗑️ Blacklist Alpha: ${deletedRecord.namaAtlet} pada ${deletedRecord.tanggal}`);
      }

      const response = await fetch(`${API_BASE}/absensi/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${publicAnonKey}`,
        },
      });

      if (response.ok) {
        // Broadcast event untuk sync dengan device lain
        await supabase.channel('absensi-changes').send({
          type: 'broadcast',
          event: 'absensi-updated',
          payload: {}
        });
        
        await fetchAbsensiList();
      }
    } catch (error) {
      console.error("Error deleting absensi:", error);
    }
  };

  const generateAutoAlpha = useCallback(async (mode?: "today" | "yesterday") => {
    try {
      const response = await fetch(`${API_BASE}/absensi/auto-alpha`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${publicAnonKey}`,
        },
        body: JSON.stringify({ mode }),
      });

      if (response.ok) {
        const result = await response.json();
        
        // Broadcast event untuk sync dengan device lain
        await supabase.channel('absensi-changes').send({
          type: 'broadcast',
          event: 'absensi-updated',
          payload: {}
        });
        
        // Refresh data setelah generate
        await fetchAbsensiList();
        
        return { 
          success: true, 
          message: result.message || "Alpha records generated successfully", 
          count: result.data?.length || 0 
        };
      } else {
        return { success: false, message: "Failed to generate auto alpha", count: 0 };
      }
    } catch (error) {
      console.error("Error generating auto alpha:", error);
      return { success: false, message: "Error generating auto alpha", count: 0 };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AbsensiContext.Provider
      value={{
        absensiList,
        setAbsensiList,
        addAbsensi,
        updateAbsensi,
        deleteAbsensi,
        isLoading,
        refreshData,
        generateAutoAlpha,
        autoAlphaEnabled,
        setAutoAlphaEnabled,
        gpsValidationEnabled,
        setGpsValidationEnabled,
      }}
    >
      {children}
    </AbsensiContext.Provider>
  );
}

export function useAbsensi() {
  const context = useContext(AbsensiContext);
  if (context === undefined) {
    throw new Error("useAbsensi must be used within an AbsensiProvider");
  }
  return context;
}