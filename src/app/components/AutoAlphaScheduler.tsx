import { useEffect } from "react";
import { useAbsensi } from "../context/AbsensiContext";

/**
 * Component untuk auto-generate Alpha setiap hari
 * 
 * CARA KERJA AUTO-ALPHA:
 * 1. Berjalan otomatis HANYA pada hari SENIN, RABU, dan JUMAT
 * 2. HANYA generate Alpha untuk atlet yang sudah melewati tanggal pendaftaran (H+1)
 * 3. Mengecek absensi dalam kurun waktu 24 jam (per hari)
 * 4. Jika atlet tidak absen dalam 24 jam tersebut → Auto-generate Alpha
 * 5. 🆕 Admin dapat ON/OFF sistem Auto-Alpha untuk periode tertentu (e.g., liburan panjang)
 * 
 * JADWAL AUTO-ALPHA:
 * - ✅ SENIN: Auto-Alpha berlaku
 * - ❌ SELASA: Auto-Alpha tidak berlaku
 * - ✅ RABU: Auto-Alpha berlaku
 * - ❌ KAMIS: Auto-Alpha tidak berlaku
 * - ✅ JUMAT: Auto-Alpha berlaku
 * - ❌ SABTU: Auto-Alpha tidak berlaku
 * - ❌ MINGGU: Auto-Alpha tidak berlaku
 * 
 * VALIDASI TANGGAL PENDAFTARAN:
 * - Auto-Alpha mulai berlaku SETELAH hari pendaftaran atlet
 * - Contoh: Atlet daftar 13 Maret 2026
 *   → Auto-Alpha mulai cek dari 14 Maret 2026 (H+1)
 *   → Jika tidak absen 14 Maret → Generate Alpha untuk 14 Maret
 * 
 * VALIDASI 24 JAM:
 * - Sistem cek per hari (midnight to midnight)
 * - Jika tidak ada absensi dalam 1 hari penuh → Alpha
 * 
 * 🔧 FITUR ON/OFF (NEW):
 * - Admin dapat mematikan Auto-Alpha saat liburan panjang atau periode khusus
 * - Status tersimpan di localStorage: "autoAlphaEnabled"
 * - Default: true (ON)
 * - Jika OFF: Sistem akan skip semua auto-generation
 */
export function AutoAlphaScheduler() {
  const { generateAutoAlpha, autoAlphaEnabled } = useAbsensi();

  useEffect(() => {
    // Helper function untuk mendapatkan tanggal lokal dalam format YYYY-MM-DD
    const getTodayLocalDate = () => {
      const today = new Date();
      const year = today.getFullYear();
      const month = String(today.getMonth() + 1).padStart(2, '0');
      const day = String(today.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    // Function untuk check dan generate Alpha otomatis
    const checkAndGenerateAlpha = async () => {
      try {
        // 🔒 CEK STATUS AUTO-ALPHA TERLEBIH DAHULU
        if (!autoAlphaEnabled) {
          console.log("⏸️ Auto-Alpha DISABLED oleh Admin. Skip auto-generation.");
          return;
        }

        const today = new Date();
        const dayOfWeek = today.getDay(); // 0=Minggu, 1=Senin, 2=Selasa, 3=Rabu, 4=Kamis, 5=Jumat, 6=Sabtu
        const todayStr = getTodayLocalDate();
        
        // Array hari dalam bahasa Indonesia untuk logging
        const hariIndonesia = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
        const namaHariIni = hariIndonesia[dayOfWeek];
        
        // ⚠️ VALIDASI KETAT: Auto-Alpha HANYA berjalan pada Senin (1), Rabu (3), dan Jumat (5)
        const isAutoAlphaDay = dayOfWeek === 1 || dayOfWeek === 3 || dayOfWeek === 5;
        
        if (!isAutoAlphaDay) {
          console.log(`⏸️ Auto-Alpha tidak aktif hari ini (${namaHariIni}, dayOfWeek=${dayOfWeek}). Auto-Alpha hanya berlaku pada Senin (1), Rabu (3), dan Jumat (5).`);
          // 🔥 CLEAR localStorage jika bukan hari Auto-Alpha untuk mencegah stuck
          localStorage.removeItem("lastAutoAlphaCheck");
          return;
        }
        
        console.log(`✅ Hari ini ${namaHariIni} (dayOfWeek=${dayOfWeek}) - Auto-Alpha aktif!`);
        
        const lastCheckDate = localStorage.getItem("lastAutoAlphaCheck");
        
        // Cek apakah sudah dijalankan hari ini
        if (lastCheckDate !== todayStr) {
          console.log(`🔄 Running auto-alpha check for yesterday (${namaHariIni})...`);
          
          // Generate Alpha untuk kemarin (mode default)
          // Ini akan otomatis skip atlet yang belum melewati tanggalDaftar
          const result = await generateAutoAlpha("yesterday");
          
          if (result.success) {
            console.log(`✅ Auto-Alpha: ${result.count} records generated (atlet yang tidak absen dalam 24 jam terakhir)`);
            // Simpan tanggal terakhir check
            localStorage.setItem("lastAutoAlphaCheck", todayStr);
          } else {
            console.error("❌ Auto-Alpha failed:", result.message);
          }
        } else {
          console.log(`✓ Auto-alpha already checked today (${namaHariIni} ${todayStr})`);
        }
      } catch (error) {
        console.error("❌ Error in auto-alpha scheduler:", error);
      }
    };

    // Jalankan check pertama kali saat app load
    checkAndGenerateAlpha();

    // Set interval untuk check setiap 1 jam (akan skip jika sudah run hari ini)
    const intervalId = setInterval(() => {
      checkAndGenerateAlpha();
    }, 60 * 60 * 1000); // 1 jam

    // Cleanup interval saat component unmount
    return () => {
      clearInterval(intervalId);
    };
  }, [autoAlphaEnabled]); // Tambahkan dependency autoAlphaEnabled

  // Component ini tidak render apa-apa
  return null;
}