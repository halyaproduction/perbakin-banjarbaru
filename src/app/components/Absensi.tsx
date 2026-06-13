import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Switch } from "./ui/switch";
import { 
  CalendarCheck, 
  UserCheck, 
  Clock, 
  Trash2, 
  Plus,
  CheckCircle,
  XCircle,
  AlertCircle,
  Download,
  Filter,
  RefreshCw,
  MapPin,
  Navigation,
  FileText,
  Radio
} from "lucide-react";
import { useAbsensi } from "../context/AbsensiContext";
import { useAtlet } from "../context/AtletContext";
import { useAuth } from "../context/AuthContext";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import logoPerbakin from "figma:asset/f60abb40fe70c89f7183b611f4da423b29b853ca.png";

// ========================================
// GPS CONFIGURATION - Simple & Clear
// ========================================
const GPS_CONFIG = {
  // GPS SELALU AKTIF - tidak ada opsi bypass
  // Koordinat PERBAKIN Banjarbaru (Verified: 3°27'03.2"S 114°48'12.4"E)
  // Konversi DMS ke Decimal dengan presisi tinggi (10 desimal)
  TARGET_LAT: -3.4508888889,
  TARGET_LNG: 114.8034444444,
  TARGET_NAME: "PERBAKIN Banjarbaru",
  
  // Radius yang diperbolehkan (meter)
  ALLOWED_RADIUS: 500,
  
  // Retry attempts untuk GPS detection
  MAX_RETRY_ATTEMPTS: 4,
};

// Strategi retry GPS dengan berbagai metode
const GPS_RETRY_STRATEGIES = [
  {
    attempt: 1,
    name: "High Accuracy Mode",
    options: { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
  },
  {
    attempt: 2,
    name: "Extended Timeout",
    options: { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
  },
  {
    attempt: 3,
    name: "Balanced Mode",
    options: { enableHighAccuracy: false, timeout: 15000, maximumAge: 5000 }
  },
  {
    attempt: 4,
    name: "Low Accuracy Mode",
    options: { enableHighAccuracy: false, timeout: 25000, maximumAge: 10000 }
  },
];

// Helper function untuk menghitung jarak antara 2 koordinat (Haversine formula)
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  // Haversine formula untuk menghitung jarak di permukaan bumi
  const R = 6371000; // Earth radius in meters (lebih presisi: 6371 km = 6371000 m)
  
  // Convert degrees to radians
  const toRad = (deg: number) => deg * (Math.PI / 180);
  
  const φ1 = toRad(lat1);
  const φ2 = toRad(lat2);
  const Δφ = toRad(lat2 - lat1);
  const Δλ = toRad(lon2 - lon1);

  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
          Math.cos(φ1) * Math.cos(φ2) *
          Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  const distance = R * c; // Distance in meters
  
  // Debug logging
  console.log('📍 GPS Distance Calculation:');
  console.log(`  Current Position: ${lat1.toFixed(6)}, ${lon1.toFixed(6)}`);
  console.log(`  Target Position: ${lat2.toFixed(6)}, ${lon2.toFixed(6)}`);
  console.log(`  Calculated Distance: ${distance.toFixed(2)} meters (${(distance/1000).toFixed(2)} km)`);
  
  return distance;
}

// Helper function untuk mendapatkan tanggal lokal dalam format YYYY-MM-DD
function getLocalDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Helper function untuk mendapatkan waktu lokal dalam format HH:MM
function getLocalTimeString(date: Date): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

// Helper function untuk mendapatkan nama hari dalam bahasa Indonesia
function getNamaHari(tanggal: string): string {
  const namaHari = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const date = new Date(tanggal);
  return namaHari[date.getDay()];
}

export function Absensi() {
  const { absensiList, addAbsensi, deleteAbsensi, generateAutoAlpha, autoAlphaEnabled, setAutoAlphaEnabled, gpsValidationEnabled, setGpsValidationEnabled } = useAbsensi();
  const { atletList } = useAtlet();
  const { role } = useAuth();
  const isAdmin = role === "admin";
  
  // Ref untuk scroll ke form
  const formRef = useRef<HTMLDivElement>(null);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [currentDateTime, setCurrentDateTime] = useState(new Date());
  const [formData, setFormData] = useState({
    namaAtlet: "",
    tanggal: getLocalDateString(new Date()),
    waktu: getLocalTimeString(new Date()),
    status: "Hadir" as "Hadir" | "Izin" | "Sakit" | "Alpha",
    keterangan: "",
    kategori: "10M Air Pistol" as "10M Air Pistol" | "10M Air Rifle" | "OutDoor",
  });

  const [filterKategori, setFilterKategori] = useState<string>("Semua");
  const [filterStatus, setFilterStatus] = useState<string>("Semua");
  
  // Filter untuk rekapan
  const [isRekapOpen, setIsRekapOpen] = useState(false);
  const [rekapFilter, setRekapFilter] = useState({
    bulan: new Date().getMonth() + 1,
    tahun: new Date().getFullYear(),
    tanggalMulai: "",
    tanggalAkhir: "",
  });

  const [isGeneratingAlpha, setIsGeneratingAlpha] = useState(false);
  
  // ========================================
  // GPS STATE - SIMPLE VERSION
  // ========================================
  const [gpsState, setGpsState] = useState({
    isChecking: false,
    latitude: null as number | null,
    longitude: null as number | null,
    distance: null as number | null,
    isWithinRange: false,
    error: "",
    retryAttempt: 0,
    currentStrategy: "",
  });

  // Filter untuk rekapan berdasarkan bulan dan tahun
  const getRekapData = () => {
    return absensiList.filter((absensi) => {
      const absensiDate = new Date(absensi.tanggal);
      const absensiMonth = absensiDate.getMonth() + 1;
      const absensiYear = absensiDate.getFullYear();
      
      // Filter berdasarkan bulan/tahun atau range tanggal
      if (rekapFilter.tanggalMulai && rekapFilter.tanggalAkhir) {
        // Jika ada filter tanggal range, gunakan range
        const tanggalAbsensi = absensi.tanggal; // format YYYY-MM-DD
        return tanggalAbsensi >= rekapFilter.tanggalMulai && tanggalAbsensi <= rekapFilter.tanggalAkhir;
      } else {
        // Jika tidak ada filter tanggal, gunakan filter bulan/tahun
        return absensiMonth === rekapFilter.bulan && absensiYear === rekapFilter.tahun;
      }
    });
  };

  // Update real-time clock (hanya untuk display, tidak auto-update form Admin)
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentDateTime(now);
      
      // ⚠️ ADMIN: Tanggal & waktu TIDAK auto-update, bisa diubah manual
      // Auto-update HANYA untuk Atlet (untuk konsistensi waktu absen)
      if (isFormOpen && !isAdmin) {
        setFormData(prev => ({
          ...prev,
          tanggal: getLocalDateString(now),
          waktu: getLocalTimeString(now),
        }));
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [isFormOpen, isAdmin]);

  // GPS Check untuk Atlet - CONDITIONAL BASED ON FLAG
  useEffect(() => {
    // GPS check hanya jika: form open, bukan admin, dan GPS validation ENABLED
    const shouldCheckGPS = isFormOpen && !isAdmin && gpsValidationEnabled;
    
    if (shouldCheckGPS) {
      checkLocationWithRetry();
      
      // Auto-refresh setiap 15 detik
      const interval = setInterval(() => {
        if (gpsState.retryAttempt === 0) {
          // Hanya auto-refresh jika tidak sedang dalam retry process
          checkLocationWithRetry();
        }
      }, 15000);
      
      return () => clearInterval(interval);
    } else {
      // Reset GPS state jika form ditutup, admin, atau GPS validation OFF
      setGpsState({
        isChecking: false,
        latitude: null,
        longitude: null,
        distance: null,
        isWithinRange: false,
        error: "",
        retryAttempt: 0,
        currentStrategy: "",
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFormOpen, isAdmin, gpsValidationEnabled]);

  // Auto-scroll ke form ketika dibuka
  useEffect(() => {
    if (isFormOpen && formRef.current) {
      const yOffset = -100;
      const y = formRef.current.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  }, [isFormOpen]);

  // Auto-change status jika GPS tidak dalam jangkauan (untuk Atlet)
  useEffect(() => {
    if (!isAdmin && isFormOpen) {
      // Jika GPS sudah terdeteksi tapi diluar jangkauan dan status masih "Hadir"
      if (!gpsState.isWithinRange && gpsState.distance !== null && formData.status === "Hadir") {
        // Ubah ke Izin sebagai default
        setFormData(prev => ({ ...prev, status: "Izin" }));
      }
    }
  }, [gpsState.isWithinRange, gpsState.distance, isAdmin, isFormOpen]);

  // ========================================
  // CHECK LOCATION WITH RETRY - 4 STRATEGIES
  // ========================================
  const checkLocationWithRetry = async () => {
    // Check jika browser support Geolocation
    if (!navigator.geolocation) {
      setGpsState({
        isChecking: false,
        latitude: null,
        longitude: null,
        distance: null,
        isWithinRange: false,
        error: "❌ Browser tidak mendukung GPS",
        retryAttempt: GPS_CONFIG.MAX_RETRY_ATTEMPTS,
        currentStrategy: "Sistem menyarankan menggunakan browser lain seperti Chrome, Firefox, atau Edge.",
      });
      return;
    }

    // Try setiap strategi satu per satu dengan delay untuk visibility
    for (const strategy of GPS_RETRY_STRATEGIES) {
      // Update UI dengan strategi yang sedang dicoba
      setGpsState(prev => ({
        ...prev,
        isChecking: true,
        error: "",
        retryAttempt: strategy.attempt,
        currentStrategy: strategy.name,
      }));

      // Delay kecil agar user melihat progress indicator (skip untuk attempt pertama)
      if (strategy.attempt > 1) {
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      try {
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(
            resolve,
            reject,
            strategy.options
          );
        });

        const { latitude, longitude } = position.coords;
        
        // Hitung jarak ke target
        const distance = calculateDistance(
          latitude,
          longitude,
          GPS_CONFIG.TARGET_LAT,
          GPS_CONFIG.TARGET_LNG
        );
        
        const isWithinRange = distance <= GPS_CONFIG.ALLOWED_RADIUS;

        // SUCCESS! Set state dan keluar dari loop
        setGpsState({
          isChecking: false,
          latitude,
          longitude,
          distance,
          isWithinRange,
          error: "",
          retryAttempt: 0,
          currentStrategy: "",
        });
        
        return; // Sukses, keluar dari function
      } catch (error: any) {
        // Jika ini adalah attempt terakhir, simpan error
        if (strategy.attempt === GPS_CONFIG.MAX_RETRY_ATTEMPTS) {
          let errorMessage = "❌ Gagal mendapatkan lokasi GPS setelah 4 percobaan.";
          
          if (error.code === 1) {
            errorMessage = "❌ GPS diblokir. Aktifkan izin lokasi di browser Anda.";
          } else if (error.code === 2) {
            errorMessage = "❌ Sinyal GPS tidak tersedia. Pastikan GPS perangkat aktif dan Anda berada di area terbuka.";
          } else if (error.code === 3) {
            errorMessage = "❌ Koneksi GPS timeout. Sinyal GPS terlalu lemah.";
          }

          setGpsState({
            isChecking: false,
            latitude: null,
            longitude: null,
            distance: null,
            isWithinRange: false,
            error: errorMessage,
            retryAttempt: GPS_CONFIG.MAX_RETRY_ATTEMPTS,
            currentStrategy: "Sistem menyarankan: Coba gunakan browser lain (Chrome/Firefox/Edge), aktifkan GPS perangkat, atau pindah ke area dengan sinyal GPS lebih baik.",
          });
        } else {
          // Bukan attempt terakhir, delay sebentar sebelum lanjut ke strategi berikutnya
          await new Promise(resolve => setTimeout(resolve, 300));
        }
        // Lanjutkan ke strategi berikutnya
        continue;
      }
    }
  };

  // ========================================
  // MANUAL RETRY - Reset state dan jalankan retry
  // ========================================
  const handleManualRetry = () => {
    // Set loading state langsung agar user melihat progress
    setGpsState({
      isChecking: true,
      latitude: null,
      longitude: null,
      distance: null,
      isWithinRange: false,
      error: "",
      retryAttempt: 0,
      currentStrategy: "Memulai pencarian GPS...",
    });
    
    // Jalankan retry
    setTimeout(() => {
      checkLocationWithRetry();
    }, 50);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.namaAtlet) {
      alert("Nama atlet harus diisi!");
      return;
    }

    // Validasi lokasi untuk Atlet (bukan Admin) - CEK FLAG GPS VALIDATION
    if (!isAdmin && gpsValidationEnabled) {
      // Jika pilih "Hadir" tapi diluar jangkauan
      if (formData.status === "Hadir" && !gpsState.isWithinRange && gpsState.distance !== null) {
        alert(
          `❌ Status 'Hadir' tidak dapat dipilih!\n\n` +
          `Anda berada di luar radius ${GPS_CONFIG.ALLOWED_RADIUS}m dari ${GPS_CONFIG.TARGET_NAME}.\n\n` +
          `Jarak Anda: ${gpsState.distance.toFixed(0)} meter\n\n` +
          `Silakan pilih status: Izin, Sakit, atau Alpha.`
        );
        return;
      }
    }

    const newAbsensi = {
      id: Date.now().toString(),
      ...formData,
    };

    addAbsensi(newAbsensi);
    setIsFormOpen(false);
    
    // Reset form dengan tanggal dan waktu lokal yang benar
    const now = new Date();
    setFormData({
      namaAtlet: "",
      tanggal: getLocalDateString(now),
      waktu: getLocalTimeString(now),
      status: "Hadir",
      keterangan: "",
      kategori: "10M Air Pistol",
    });
    
    // Reset GPS state
    setGpsState({
      isChecking: false,
      latitude: null,
      longitude: null,
      distance: null,
      isWithinRange: false,
      error: "",
      retryAttempt: 0,
      currentStrategy: "",
    });
  };

  const handleDelete = (id: string) => {
    if (window.confirm("Yakin ingin menghapus data absensi ini?")) {
      deleteAbsensi(id);
    }
  };

  // Filter absensi
  const filteredAbsensi = absensiList.filter((absensi) => {
    const matchKategori = filterKategori === "Semua" || absensi.kategori === filterKategori;
    const matchStatus = filterStatus === "Semua" || absensi.status === filterStatus;
    return matchKategori && matchStatus;
  });
  
  const rekapData = getRekapData();

  // Statistik rekap
  const rekapHadir = rekapData.filter(a => a.status === "Hadir").length;
  const rekapIzin = rekapData.filter(a => a.status === "Izin").length;
  const rekapSakit = rekapData.filter(a => a.status === "Sakit").length;
  const rekapAlpha = rekapData.filter(a => a.status === "Alpha").length;

  // Function download CSV
  const handleDownloadCSV = () => {
    const namaBulan = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    
    const csvHeaders = "No,Nama Atlet,Tanggal,Waktu,Status,Kategori,Keterangan\n";
    const csvData = rekapData
      .map((absensi, index) => {
        return `${index + 1},"${absensi.namaAtlet}","${absensi.tanggal}","${absensi.waktu}","${absensi.status}","${absensi.kategori}","${absensi.keterangan || '-'}"`;
      })
      .join("\n");
    
    const statistik = `\n\nSTATISTIK REKAPAN\nHadir,${rekapHadir}\nIzin,${rekapIzin}\nSakit,${rekapSakit}\nAlpha,${rekapAlpha}\nTotal,${rekapData.length}`;
    
    const csvContent = csvHeaders + csvData + statistik;
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    
    link.setAttribute("href", url);
    link.setAttribute("download", `Rekap_Absensi_${namaBulan[rekapFilter.bulan - 1]}_${rekapFilter.tahun}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Function download PDF
  const handleDownloadPDF = async () => {
    const namaBulan = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];

    const doc = new jsPDF();
    
    // Load and add logo
    try {
      const img = new Image();
      img.src = logoPerbakin;
      
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });
      
      doc.addImage(img, 'PNG', 20, 10, 25, 25);
    } catch (error) {
      console.error('Error loading logo:', error);
    }
    
    // === HEADER SECTION ===
    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.text("PERBAKIN BANJARBARU", 105, 18, { align: "center" });
    
    doc.setFontSize(12);
    doc.setFont("helvetica", "normal");
    doc.text("Persatuan Menembak & Berburu Indonesia", 105, 25, { align: "center" });
    
    doc.setFontSize(10);
    doc.text("Jalan Nuri No. 8 Kel. Komet kec. Banjarbaru Utara", 105, 31, { align: "center" });
    
    // Line separator
    doc.setLineWidth(0.5);
    doc.line(14, 38, 196, 38);
    
    // === DOCUMENT TITLE ===
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    
    let periodeText = "";
    if (rekapFilter.tanggalMulai && rekapFilter.tanggalAkhir) {
      periodeText = `Periode: ${rekapFilter.tanggalMulai} s/d ${rekapFilter.tanggalAkhir}`;
    } else {
      periodeText = `Bulan: ${namaBulan[rekapFilter.bulan - 1]} ${rekapFilter.tahun}`;
    }
    
    doc.text("REKAPAN ABSENSI ATLET", 105, 46, { align: "center" });
    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");
    doc.text(periodeText, 105, 52, { align: "center" });
    
    // === STATISTIK SECTION ===
    const startYStats = 60;
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text("STATISTIK KEHADIRAN", 14, startYStats);
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    
    const col1X = 14;
    const col2X = 110;
    const lineHeight = 6;
    let currentY = startYStats + 6;
    
    doc.text(`Hadir`, col1X, currentY);
    doc.text(`: ${rekapHadir} orang`, col1X + 30, currentY);
    
    doc.text(`Sakit`, col2X, currentY);
    doc.text(`: ${rekapSakit} orang`, col2X + 30, currentY);
    currentY += lineHeight;
    
    doc.text(`Izin`, col1X, currentY);
    doc.text(`: ${rekapIzin} orang`, col1X + 30, currentY);
    
    doc.text(`Alpha`, col2X, currentY);
    doc.text(`: ${rekapAlpha} orang`, col2X + 30, currentY);
    currentY += lineHeight;
    
    doc.setFont("helvetica", "bold");
    doc.text(`Total Absensi`, col1X, currentY);
    doc.text(`: ${rekapData.length} record`, col1X + 30, currentY);
    
    // === TABLE DATA ===
    const tableStartY = currentY + 8;
    
    const tableData = rekapData
      .slice()
      .reverse()
      .map((absensi, index) => [
        index + 1,
        absensi.namaAtlet,
        `${absensi.tanggal}\n(${getNamaHari(absensi.tanggal)})`,
        absensi.waktu,
        absensi.status,
        absensi.kategori,
        absensi.keterangan || "-"
      ]);

    autoTable(doc, {
      head: [["No", "Nama Atlet", "Tanggal", "Waktu", "Status", "Kategori", "Keterangan"]],
      body: tableData,
      startY: tableStartY,
      styles: {
        fontSize: 9,
        cellPadding: 3,
        overflow: "linebreak",
      },
      headStyles: {
        fillColor: [200, 0, 0],
        textColor: [255, 255, 255],
        fontStyle: "bold",
        halign: "center",
      },
      bodyStyles: {
        textColor: [0, 0, 0],
      },
      columnStyles: {
        0: { cellWidth: 10, halign: "center" },
        1: { cellWidth: 35, halign: "left" },
        2: { cellWidth: 28, halign: "center" },
        3: { cellWidth: 18, halign: "center" },
        4: { cellWidth: 20, halign: "center" },
        5: { cellWidth: 30, halign: "center" },
        6: { cellWidth: "auto", halign: "left" },
      },
      alternateRowStyles: {
        fillColor: [245, 245, 245],
      },
      theme: "grid",
      didDrawPage: (data) => {
        const pageCount = doc.getNumberOfPages();
        const pageSize = doc.internal.pageSize;
        const pageHeight = pageSize.height || pageSize.getHeight();
        
        doc.setFontSize(8);
        doc.setFont("helvetica", "italic");
        doc.text(
          `Dicetak pada: ${new Date().toLocaleString("id-ID")}`,
          14,
          pageHeight - 10
        );
        doc.text(
          `Halaman ${data.pageNumber} dari ${pageCount}`,
          pageSize.width - 14,
          pageHeight - 10,
          { align: "right" }
        );
      },
    });

    // === SIGNATURE SECTION ===
    const finalY = (doc as any).lastAutoTable.finalY || tableStartY + 20;
    const pageHeight = doc.internal.pageSize.height || doc.internal.pageSize.getHeight();
    
    if (pageHeight - finalY < 60) {
      doc.addPage();
      var signatureY = 20;
    } else {
      var signatureY = finalY + 15;
    }
    
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    
    const signatureX = 140;
    doc.text(`Banjarbaru, ${new Date().toLocaleDateString("id-ID", { 
      day: "numeric", 
      month: "long", 
      year: "numeric" 
    })}`, signatureX, signatureY);
    
    doc.text("Mengetahui,", signatureX, signatureY + 6);
    doc.text("Pengurus PERBAKIN Banjarbaru", signatureX, signatureY + 12);
    
    doc.text("(___________________)", signatureX, signatureY + 35);
    
    // Save PDF
    const fileName = rekapFilter.tanggalMulai && rekapFilter.tanggalAkhir
      ? `Rekap_Absensi_${rekapFilter.tanggalMulai}_sd_${rekapFilter.tanggalAkhir}.pdf`
      : `Rekap_Absensi_${namaBulan[rekapFilter.bulan - 1]}_${rekapFilter.tahun}.pdf`;
    
    doc.save(fileName);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "Hadir":
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case "Izin":
        return <AlertCircle className="w-5 h-5 text-blue-600" />;
      case "Sakit":
        return <AlertCircle className="w-5 h-5 text-yellow-600" />;
      case "Alpha":
        return <XCircle className="w-5 h-5 text-red-600" />;
      default:
        return null;
    }
  };

  const getStatusBadge = (status: string) => {
    const baseClass = "px-3 py-1 rounded-full text-sm font-medium";
    switch (status) {
      case "Hadir":
        return `${baseClass} bg-green-100 text-green-700`;
      case "Izin":
        return `${baseClass} bg-blue-100 text-blue-700`;
      case "Sakit":
        return `${baseClass} bg-yellow-100 text-yellow-700`;
      case "Alpha":
        return `${baseClass} bg-red-100 text-red-700`;
      default:
        return baseClass;
    }
  };

  // Statistik
  const totalHadir = absensiList.filter(a => a.status === "Hadir").length;
  const totalIzin = absensiList.filter(a => a.status === "Izin").length;
  const totalSakit = absensiList.filter(a => a.status === "Sakit").length;
  const totalAlpha = absensiList.filter(a => a.status === "Alpha").length;

  // Handle generate auto alpha
  const handleGenerateAutoAlpha = async () => {
    const today = new Date().toLocaleDateString("id-ID", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    
    if (!window.confirm(
      `Generate Alpha otomatis untuk HARI INI (${today})?\n\n` +
      `Semua atlet yang belum mengisi absensi hari ini akan otomatis ditandai sebagai Alpha.\n\n` +
      `✅ Hanya untuk atlet yang sudah melewati tanggal pendaftaran (H+1)\n` +
      `⏭️ Atlet baru yang belum melewati H+1 akan di-skip otomatis`
    )) {
      return;
    }

    setIsGeneratingAlpha(true);
    try {
      const result = await generateAutoAlpha("today");
      if (result.success) {
        alert(
          `✅ Berhasil!\n\n` +
          `${result.count} atlet yang belum absen hari ini telah ditandai Alpha.\n\n` +
          `Catatan: Sistem otomatis melewati (skip) atlet yang belum melewati H+1 dari tanggal pendaftaran.`
        );
      } else {
        alert(`❌ Gagal: ${result.message}`);
      }
    } catch (error) {
      alert("❌ Terjadi kesalahan saat generate Alpha");
      console.error(error);
    } finally {
      setIsGeneratingAlpha(false);
    }
  };

  // 🗑️ Handle cleanup Alpha Sabtu (data yang tidak seharusnya ada)
  const handleCleanupSaturdayAlpha = async () => {
    const saturdayAlphas = absensiList.filter((absensi) => {
      const date = new Date(absensi.tanggal);
      const dayOfWeek = date.getDay();
      return dayOfWeek === 6 && absensi.status === "Alpha"; // 6 = Sabtu
    });

    if (saturdayAlphas.length === 0) {
      alert("✅ Tidak ada data Alpha di hari Sabtu yang perlu dihapus!");
      return;
    }

    const confirmMessage = 
      `🗑️ HAPUS ALPHA DI HARI SABTU\n\n` +
      `Ditemukan ${saturdayAlphas.length} data Alpha di hari Sabtu yang tidak seharusnya ada.\n\n` +
      `Data yang akan dihapus:\n` +
      saturdayAlphas.map((a, i) => `${i + 1}. ${a.namaAtlet} - ${a.tanggal}`).join("\n") +
      `\n\nData ini akan di-blacklist agar tidak muncul kembali.\n\n` +
      `Lanjutkan hapus semua data ini?`;

    if (!window.confirm(confirmMessage)) {
      return;
    }

    let deletedCount = 0;
    for (const alpha of saturdayAlphas) {
      try {
        await deleteAbsensi(alpha.id);
        deletedCount++;
      } catch (error) {
        console.error(`Failed to delete Alpha: ${alpha.id}`, error);
      }
    }

    alert(`✅ Berhasil menghapus ${deletedCount} data Alpha di hari Sabtu!\n\nData telah di-blacklist dan tidak akan muncul kembali.`);
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-800 mb-2">Absensi Atlet</h2>
          <p className="text-gray-600">Kelola kehadiran dan absensi atlet latihan</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {isAdmin && (
            <>
              <Button
                onClick={handleCleanupSaturdayAlpha}
                className="bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Hapus Alpha Sabtu
              </Button>
              <Button
                onClick={handleGenerateAutoAlpha}
                disabled={isGeneratingAlpha}
                className="bg-gradient-to-r from-orange-600 to-orange-700 hover:from-orange-700 hover:to-orange-800 text-white"
              >
                {isGeneratingAlpha ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Alpha Hari Ini
                  </>
                )}
              </Button>
            </>
          )}
          <Button
            onClick={() => setIsFormOpen(!isFormOpen)}
            className="bg-gradient-to-r from-red-700 to-red-800 hover:from-red-800 hover:to-red-900"
          >
            <Plus className="w-4 h-4 mr-2" />
            Tambah Absensi
          </Button>
        </div>
      </div>

      {/* Info Box: Sistem Auto-Alpha dengan Toggle */}
      {isAdmin && (
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 mt-0.5">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${autoAlphaEnabled ? 'bg-blue-600' : 'bg-gray-400'}`}>
                <RefreshCw className="w-4 h-4 text-white" />
              </div>
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-blue-900">📋 Sistem Auto-Alpha</h3>
                  <div className="flex items-center gap-1">
                    <Radio className="w-3 h-3 text-green-600 animate-pulse" />
                    <span className="text-xs text-green-600 font-medium">Live</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-sm font-medium ${autoAlphaEnabled ? 'text-green-700' : 'text-gray-500'}`}>
                    {autoAlphaEnabled ? '✅ AKTIF' : '❌ NON-AKTIF'}
                  </span>
                  <Switch
                    checked={autoAlphaEnabled}
                    onCheckedChange={setAutoAlphaEnabled}
                    className="data-[state=checked]:bg-green-600"
                  />
                </div>
              </div>
              
              {autoAlphaEnabled ? (
                <div className="text-sm text-blue-800 space-y-1.5">
                  {(() => {
                    const today = new Date();
                    const dayOfWeek = today.getDay();
                    const hariIndonesia = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
                    const namaHariIni = hariIndonesia[dayOfWeek];
                    const isAutoAlphaDay = dayOfWeek === 1 || dayOfWeek === 3 || dayOfWeek === 5;
                    
                    return (
                      <div className={`p-3 rounded-lg border-2 mb-2 ${isAutoAlphaDay ? 'bg-green-100 border-green-400' : 'bg-orange-100 border-orange-400'}`}>
                        <p className={`font-bold ${isAutoAlphaDay ? 'text-green-800' : 'text-orange-800'}`}>
                          {isAutoAlphaDay ? '✅' : '⏸️'} Hari ini: <strong>{namaHariIni}</strong> (dayOfWeek={dayOfWeek})
                        </p>
                        <p className={`text-xs mt-1 ${isAutoAlphaDay ? 'text-green-700' : 'text-orange-700'}`}>
                          {isAutoAlphaDay 
                            ? '🟢 Auto-Alpha AKTIF hari ini - Sistem akan auto-generate Alpha untuk atlet yang tidak absen'
                            : '🔴 Auto-Alpha TIDAK AKTIF hari ini - Hanya berlaku Senin, Rabu, Jumat'}
                        </p>
                      </div>
                    );
                  })()}
                  <p>✅ <strong>Auto-Alpha hanya berlaku pada hari SENIN (1), RABU (3), dan JUMAT (5)</strong></p>
                  <p>✅ <strong>Validasi tanggal pendaftaran:</strong> Hanya berlaku untuk atlet yang sudah melewati tanggal pendaftaran (H+1)</p>
                  <p>✅ <strong>Contoh:</strong> Atlet daftar tanggal 13 Maret 2026 → Auto-Alpha mulai berlaku dari 14 Maret 2026</p>
                  <p className="pt-1 border-t border-blue-200 mt-2">
                    💡 <strong>Tombol "Alpha Hari Ini"</strong> untuk generate Alpha manual pada hari ini (jika diperlukan)
                  </p>
                  <p className="text-orange-700 font-medium">
                    ⚠️ Pada hari Selasa (2), Kamis (4), Sabtu (6), dan Minggu (0) → Auto-Alpha tidak berjalan
                  </p>
                  <div className="bg-purple-50 border border-purple-200 rounded p-3 mt-2">
                    <p className="text-sm font-semibold text-purple-900 mb-1">🔒 Sistem Blacklist Alpha</p>
                    <p className="text-xs text-purple-800">
                      Ketika Admin menghapus data Alpha, sistem akan otomatis mem-blacklist data tersebut agar 
                      <strong> tidak ter-generate ulang</strong> di masa depan (contoh: Alpha yang dihapus untuk atlet X tanggal Y tidak akan muncul lagi).
                    </p>
                  </div>
                  <div className="pt-2 border-t border-blue-200 mt-2 space-y-2">
                    <div className="flex items-center gap-1 text-green-600">
                      <Radio className="w-3 h-3" />
                      <span className="font-medium text-xs">Status tersinkronisasi realtime ke semua device</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          localStorage.removeItem("lastAutoAlphaCheck");
                          alert("✅ localStorage 'lastAutoAlphaCheck' telah dihapus!\n\nSekarang Auto-Alpha bisa run ulang untuk hari ini (jika memenuhi kriteria hari: Senin, Rabu, Jumat)");
                        }}
                        className="h-7 text-xs border-red-300 text-red-700 hover:bg-red-50"
                      >
                        🔧 Reset Check Status
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          if (!window.confirm("⚠️ HAPUS SEMUA BLACKLIST?\n\nIni akan menghapus semua record blacklist Alpha yang pernah dihapus Admin.\n\nData Alpha yang pernah dihapus bisa muncul kembali jika di-generate ulang.\n\nLanjutkan?")) {
                            return;
                          }
                          
                          let count = 0;
                          const keysToRemove: string[] = [];
                          
                          // Find all deleted-alpha keys
                          for (let i = 0; i < localStorage.length; i++) {
                            const key = localStorage.key(i);
                            if (key && key.startsWith("deleted-alpha-")) {
                              keysToRemove.push(key);
                              count++;
                            }
                          }
                          
                          // Remove them
                          keysToRemove.forEach(key => localStorage.removeItem(key));
                          
                          alert(`✅ Berhasil menghapus ${count} blacklist Alpha!\n\nData akan di-refresh...`);
                          window.location.reload();
                        }}
                        className="h-7 text-xs border-purple-300 text-purple-700 hover:bg-purple-50"
                      >
                        🗑️ Clear Blacklist
                      </Button>
                      <span className="text-xs text-gray-600">
                        (Debug tools)
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-sm text-gray-600 space-y-1.5">
                  <p>🔴 <strong>Auto-Alpha sedang dimatikan oleh Admin</strong></p>
                  <p>💡 Sistem tidak akan otomatis generate Alpha untuk atlet yang tidak absen</p>
                  <p className="text-blue-700">
                    🏖️ <strong>Cocok untuk:</strong> Liburan panjang, masa istirahat, atau periode khusus dimana absensi tidak diwajibkan
                  </p>
                  <p className="pt-1 border-t border-gray-300 mt-2 text-orange-700 font-medium">
                    ⚠️ Toggle ke <strong>ON</strong> untuk mengaktifkan kembali Auto-Alpha
                  </p>
                  <div className="pt-2 border-t border-gray-300 mt-2 flex items-center gap-1 text-green-600">
                    <Radio className="w-3 h-3" />
                    <span className="font-medium text-xs">Status tersinkronisasi realtime ke semua device</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Info Box: GPS Validation dengan Toggle */}
      {isAdmin && (
        <div className="bg-gradient-to-r from-green-50 to-teal-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 mt-0.5">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${gpsValidationEnabled ? 'bg-green-600' : 'bg-gray-400'}`}>
                <MapPin className="w-4 h-4 text-white" />
              </div>
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-green-900">🗺️ GPS Location Validation</h3>
                <div className="flex items-center gap-3 bg-white px-3 py-1.5 rounded-full border border-green-300">
                  <span className={`text-sm font-semibold ${gpsValidationEnabled ? 'text-green-700' : 'text-gray-500'}`}>
                    {gpsValidationEnabled ? 'ON' : 'OFF'}
                  </span>
                  <Switch
                    checked={gpsValidationEnabled}
                    onCheckedChange={setGpsValidationEnabled}
                  />
                </div>
              </div>
              {gpsValidationEnabled ? (
                <div className="text-sm text-gray-700 space-y-1.5">
                  <p>✅ <strong>GPS Validation AKTIF</strong></p>
                  <p>📍 Atlet hanya bisa absen <strong>Hadir</strong> jika berada dalam radius <strong>{GPS_CONFIG.ALLOWED_RADIUS}m</strong> dari PERBAKIN Banjarbaru</p>
                  <p>🎯 Koordinat Target: <code className="bg-white px-2 py-0.5 rounded text-xs">{GPS_CONFIG.TARGET_LAT.toFixed(6)}, {GPS_CONFIG.TARGET_LNG.toFixed(6)}</code></p>
                  <p className="text-orange-700 font-medium">⚠️ Atlet di luar radius hanya bisa pilih: Izin, Sakit, atau Alpha</p>
                  <div className="pt-2 border-t border-green-200 mt-2 flex items-center gap-1 text-green-600">
                    <Radio className="w-3 h-3" />
                    <span className="font-medium text-xs">Status tersinkronisasi realtime ke semua device</span>
                  </div>
                </div>
              ) : (
                <div className="text-sm text-gray-700 space-y-1.5">
                  <p>🔴 <strong>GPS Validation sedang DIMATIKAN</strong></p>
                  <p>🌍 Atlet bisa absen <strong>Hadir</strong> dari lokasi manapun (bypass GPS check)</p>
                  <p className="text-blue-700">
                    💡 <strong>Cocok untuk:</strong> Latihan outdoor, event di luar lapangan, atau situasi khusus dimana atlet tidak berada di lokasi PERBAKIN
                  </p>
                  <p className="pt-1 border-t border-gray-300 mt-2 text-orange-700 font-medium">
                    ⚠️ Toggle ke <strong>ON</strong> untuk mengaktifkan kembali validasi GPS
                  </p>
                  <div className="pt-2 border-t border-gray-300 mt-2 flex items-center gap-1 text-green-600">
                    <Radio className="w-3 h-3" />
                    <span className="font-medium text-xs">Status tersinkronisasi realtime ke semua device</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Form Input Absensi ADMIN */}
      {isFormOpen && isAdmin && (
        <Card ref={formRef}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserCheck className="w-5 h-5" />
              Form Absensi (Admin)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {/* GPS Config Info for Admin */}
            <div className="mb-6 p-4 rounded-lg border-2 border-blue-300 bg-blue-50">
              <div className="flex items-start gap-3">
                <Navigation className="w-6 h-6 text-blue-600 flex-shrink-0" />
                <div className="flex-1">
                  <h4 className="font-semibold text-blue-900 mb-2">📍 Konfigurasi GPS Target</h4>
                  <div className="space-y-1 text-sm text-blue-800">
                    <p><strong>Nama:</strong> {GPS_CONFIG.TARGET_NAME}</p>
                    <p><strong>Koordinat:</strong> {GPS_CONFIG.TARGET_LAT.toFixed(6)}, {GPS_CONFIG.TARGET_LNG.toFixed(6)}</p>
                    <p><strong>Radius:</strong> {GPS_CONFIG.ALLOWED_RADIUS} meter</p>
                    <a 
                      href={`https://www.google.com/maps/search/?api=1&query=${GPS_CONFIG.TARGET_LAT},${GPS_CONFIG.TARGET_LNG}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline inline-block mt-2 font-medium"
                    >
                      🗺️ Verifikasi Lokasi di Google Maps
                    </a>
                  </div>
                  <p className="text-xs text-blue-600 mt-3 p-2 bg-blue-100 rounded">
                    💡 Koordinat ini digunakan untuk validasi GPS atlet. Pastikan koordinat sudah benar dengan membuka link Google Maps di atas.
                  </p>
                </div>
              </div>
            </div>

            {/* Info: Fleksibilitas Admin */}
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-300 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-green-600 rounded-full flex items-center justify-center">
                    <Clock className="w-4 h-4 text-white" />
                  </div>
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-green-900 mb-1">✨ Fleksibilitas Waktu untuk Admin</h4>
                  <p className="text-sm text-green-800">
                    <strong>Admin dapat mengubah tanggal & waktu secara manual</strong> untuk keperluan input data retroaktif 
                    (misal: memasukkan absensi kemarin yang tertinggal, koreksi data, dll). Berbeda dengan form Atlet yang otomatis realtime.
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="namaAtlet">Nama Atlet</Label>
                  <select
                    id="namaAtlet"
                    value={formData.namaAtlet}
                    onChange={(e) =>
                      setFormData({ ...formData, namaAtlet: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                    required
                  >
                    <option value="">Pilih Atlet</option>
                    {atletList.map((atlet) => (
                      <option key={atlet.id} value={atlet.nama}>
                        {atlet.nama}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="kategori">Kategori</Label>
                  <select
                    id="kategori"
                    value={formData.kategori}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        kategori: e.target.value as "10M Air Pistol" | "10M Air Rifle" | "OutDoor",
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                  >
                    <option value="10M Air Pistol">10M Air Pistol</option>
                    <option value="10M Air Rifle">10M Air Rifle</option>
                    <option value="OutDoor">OutDoor</option>
                  </select>
                </div>

                {/* Tanggal & Waktu dengan Quick Set Button */}
                <div className="bg-green-50 border border-green-200 rounded-lg p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-green-900 text-sm">📅 Tanggal & Waktu Absensi</h4>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        const now = new Date();
                        setFormData({
                          ...formData,
                          tanggal: getLocalDateString(now),
                          waktu: getLocalTimeString(now),
                        });
                      }}
                      className="bg-blue-600 hover:bg-blue-700 text-xs h-8"
                    >
                      <Clock className="w-3 h-3 mr-1" />
                      Set ke Sekarang
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="tanggal" className="flex items-center gap-2 text-sm">
                        Tanggal
                        <span className="text-xs text-green-600 font-medium">✏️ Editable</span>
                      </Label>
                      <Input
                        id="tanggal"
                        type="date"
                        value={formData.tanggal}
                        onChange={(e) =>
                          setFormData({ ...formData, tanggal: e.target.value })
                        }
                        required
                        className="border-green-300 focus:ring-green-500"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="waktu" className="flex items-center gap-2 text-sm">
                        Waktu
                        <span className="text-xs text-green-600 font-medium">✏️ Editable</span>
                      </Label>
                      <Input
                        id="waktu"
                        type="time"
                        value={formData.waktu}
                        onChange={(e) =>
                          setFormData({ ...formData, waktu: e.target.value })
                        }
                        required
                        className="border-green-300 focus:ring-green-500"
                      />
                    </div>
                  </div>

                  <p className="text-xs text-gray-600 bg-blue-50 p-2 rounded border border-blue-200">
                    💡 <strong>Admin memiliki fleksibilitas:</strong> Ubah tanggal & waktu sesuai kebutuhan untuk input data retroaktif (misal: absen kemarin yang tertinggal) atau klik tombol "Set ke Sekarang" untuk waktu realtime
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="status">Status</Label>
                  <select
                    id="status"
                    value={formData.status}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        status: e.target.value as "Hadir" | "Izin" | "Sakit" | "Alpha",
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                  >
                    <option value="Hadir">Hadir</option>
                    <option value="Izin">Izin</option>
                    <option value="Sakit">Sakit</option>
                    <option value="Alpha">Alpha</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="keterangan">Keterangan</Label>
                  <Input
                    id="keterangan"
                    type="text"
                    placeholder="Keterangan tambahan (opsional)"
                    value={formData.keterangan}
                    onChange={(e) =>
                      setFormData({ ...formData, keterangan: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  type="submit"
                  className="bg-gradient-to-r from-red-700 to-red-800 hover:from-red-800 hover:to-red-900"
                >
                  Simpan Absensi
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsFormOpen(false)}
                >
                  Batal
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Form Input Absensi ATLET dengan GPS */}
      {isFormOpen && !isAdmin && (
        <Card ref={formRef}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserCheck className="w-5 h-5" />
              Form Absensi Atlet
              <span className="text-sm font-normal text-gray-500 ml-2">
                (Tanggal & Waktu Real-time)
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {/* Info GPS Validation Status untuk Atlet */}
            {!gpsValidationEnabled && (
              <div className="mb-4 p-3 rounded-lg bg-green-100 border-2 border-green-400">
                <div className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-green-700" />
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-green-900">🌍 GPS Validation OFF</p>
                    <p className="text-xs text-green-800">Anda bisa absen Hadir dari lokasi manapun (tidak perlu berada di PERBAKIN)</p>
                  </div>
                </div>
              </div>
            )}

            {/* GPS Status Card - CONDITIONAL BASED ON FLAG */}
            {gpsValidationEnabled && (
              <div className="mb-6 p-4 rounded-lg border-2 bg-gradient-to-r from-blue-50 to-indigo-50">
                <div className="flex items-start gap-3">
                {gpsState.isChecking ? (
                  <>
                    <div className="animate-spin">
                      <Navigation className="w-6 h-6 text-blue-600" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900 mb-1">
                        🔍 Mengecek Lokasi GPS...
                      </h4>
                      <p className="text-sm text-gray-600 mb-2">
                        Mohon tunggu, sistem sedang mendapatkan koordinat Anda.
                      </p>
                      {gpsState.retryAttempt > 0 && (
                        <div className="bg-white/70 rounded p-2 mt-2">
                          <p className="text-xs font-semibold text-blue-800">
                            📡 Percobaan {gpsState.retryAttempt} dari {GPS_CONFIG.MAX_RETRY_ATTEMPTS}
                          </p>
                          <p className="text-xs text-blue-700 mt-1">
                            Strategi: {gpsState.currentStrategy}
                          </p>
                        </div>
                      )}
                    </div>
                  </>
                ) : gpsState.error ? (
                  <>
                    <XCircle className="w-6 h-6 text-red-600 flex-shrink-0" />
                    <div className="flex-1">
                      <h4 className="font-semibold text-red-900 mb-1">❌ GPS Tidak Tersedia</h4>
                      <p className="text-sm text-red-700 mb-2">{gpsState.error}</p>
                      
                      {gpsState.retryAttempt === GPS_CONFIG.MAX_RETRY_ATTEMPTS && gpsState.currentStrategy && (
                        <div className="bg-yellow-50 border border-yellow-300 rounded-lg p-3 mb-3">
                          <p className="text-xs font-semibold text-yellow-900 mb-1">💡 SARAN SISTEM:</p>
                          <p className="text-xs text-yellow-800">
                            {gpsState.currentStrategy}
                          </p>
                        </div>
                      )}
                      
                      <Button
                        type="button"
                        onClick={handleManualRetry}
                        variant="default"
                        size="sm"
                        className="text-xs bg-blue-600 hover:bg-blue-700"
                      >
                        <RefreshCw className="w-3 h-3 mr-1" />
                        Coba Lagi (4 Strategi)
                      </Button>
                    </div>
                  </>
                ) : gpsState.distance !== null ? (
                    <>
                      {gpsState.isWithinRange ? (
                        <>
                          <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0" />
                          <div className="flex-1">
                            <h4 className="font-semibold text-green-900 mb-1">✅ Lokasi Terverifikasi</h4>
                            <p className="text-sm text-green-700 mb-1">
                              📍 Anda berada di {GPS_CONFIG.TARGET_NAME}
                            </p>
                            <p className="text-xs text-gray-600">
                              Jarak: {gpsState.distance.toFixed(0)} meter (Max: {GPS_CONFIG.ALLOWED_RADIUS}m)
                            </p>
                            <div className="mt-2 p-2 bg-white/50 rounded text-xs text-gray-500 space-y-1">
                              <p>📱 Lokasi Anda: {gpsState.latitude?.toFixed(6)}, {gpsState.longitude?.toFixed(6)}</p>
                              <p>🎯 Target: {GPS_CONFIG.TARGET_LAT.toFixed(6)}, {GPS_CONFIG.TARGET_LNG.toFixed(6)}</p>
                              <p>📏 Jarak: {gpsState.distance.toFixed(2)}m ({(gpsState.distance / 1000).toFixed(2)}km)</p>
                            </div>
                          </div>
                        </>
                      ) : (
                        <>
                          <AlertCircle className="w-6 h-6 text-orange-600 flex-shrink-0" />
                          <div className="flex-1">
                            <h4 className="font-semibold text-orange-900 mb-1">⚠️ Diluar Jangkauan</h4>
                            <p className="text-sm text-orange-700 mb-1">
                              Anda terlalu jauh dari {GPS_CONFIG.TARGET_NAME}
                            </p>
                            <p className="text-xs text-gray-600">
                              Jarak: {gpsState.distance.toFixed(0)} meter | Max: {GPS_CONFIG.ALLOWED_RADIUS} meter
                            </p>
                            <div className="mt-2 p-2 bg-white/50 rounded text-xs text-gray-500 space-y-1">
                              <p>📱 Lokasi Anda: {gpsState.latitude?.toFixed(6)}, {gpsState.longitude?.toFixed(6)}</p>
                              <p>🎯 Target: {GPS_CONFIG.TARGET_LAT.toFixed(6)}, {GPS_CONFIG.TARGET_LNG.toFixed(6)}</p>
                              <p>📏 Jarak: {gpsState.distance.toFixed(2)}m ({(gpsState.distance / 1000).toFixed(2)}km)</p>
                              <a 
                                href={`https://www.google.com/maps/dir/${gpsState.latitude},${gpsState.longitude}/${GPS_CONFIG.TARGET_LAT},${GPS_CONFIG.TARGET_LNG}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:underline inline-block mt-1"
                              >
                                🗺️ Lihat di Google Maps
                              </a>
                            </div>
                            <p className="text-xs font-semibold text-orange-800 mt-2">
                              📵 Status "Hadir" tidak tersedia. Gunakan Izin/Sakit jika tidak bisa hadir.
                            </p>
                          </div>
                        </>
                      )}
                    </>
                  ) : null}
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="namaAtlet">Nama Atlet</Label>
                  <select
                    id="namaAtlet"
                    value={formData.namaAtlet}
                    onChange={(e) =>
                      setFormData({ ...formData, namaAtlet: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                    required
                  >
                    <option value="">Pilih Atlet</option>
                    {atletList.map((atlet) => (
                      <option key={atlet.id} value={atlet.nama}>
                        {atlet.nama}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="kategori">Kategori</Label>
                  <select
                    id="kategori"
                    value={formData.kategori}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        kategori: e.target.value as "10M Air Pistol" | "10M Air Rifle" | "OutDoor",
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                  >
                    <option value="10M Air Pistol">10M Air Pistol</option>
                    <option value="10M Air Rifle">10M Air Rifle</option>
                    <option value="OutDoor">OutDoor</option>
                  </select>
                </div>

                {/* Tanggal & Waktu Otomatis untuk Atlet */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-4">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-blue-600" />
                    <h4 className="font-semibold text-blue-900 text-sm">📅 Tanggal & Waktu Absensi (Otomatis)</h4>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="tanggal">Tanggal</Label>
                      <Input
                        id="tanggal"
                        type="date"
                        value={formData.tanggal}
                        disabled
                        className="bg-gray-100 cursor-not-allowed"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="waktu">Waktu</Label>
                      <Input
                        id="waktu"
                        type="time"
                        value={formData.waktu}
                        disabled
                        className="bg-gray-100 cursor-not-allowed"
                        required
                      />
                    </div>
                  </div>

                  <p className="text-xs text-blue-700 bg-blue-100 p-2 rounded border border-blue-300">
                    🔒 <strong>Untuk Atlet:</strong> Tanggal & waktu otomatis mengikuti waktu real-time (tidak dapat diubah) untuk menjamin akurasi data kehadiran
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="status">
                    Status
                    {gpsValidationEnabled && !gpsState.isWithinRange && gpsState.distance !== null && (
                      <span className="text-xs text-orange-600 ml-2">
                        (Hadir tidak tersedia - lokasi diluar jangkauan)
                      </span>
                    )}
                    {gpsValidationEnabled && gpsState.distance === null && (
                      <span className="text-xs text-blue-600 ml-2">
                        (Menunggu verifikasi GPS...)
                      </span>
                    )}
                    {!gpsValidationEnabled && (
                      <span className="text-xs text-green-600 ml-2">
                        (GPS OFF - semua status tersedia)
                      </span>
                    )}
                  </Label>
                  <select
                    id="status"
                    value={formData.status}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        status: e.target.value as "Hadir" | "Izin" | "Sakit" | "Alpha",
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                  >
                    {/* Hadir: muncul jika GPS validation OFF atau GPS terdeteksi DAN dalam jangkauan */}
                    {(!gpsValidationEnabled || (gpsState.isWithinRange && gpsState.distance !== null)) && (
                      <option value="Hadir">✅ Hadir</option>
                    )}
                    <option value="Izin">🔵 Izin</option>
                    <option value="Sakit">🟡 Sakit</option>
                    <option value="Alpha">🔴 Alpha</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="keterangan">Keterangan</Label>
                  <Input
                    id="keterangan"
                    type="text"
                    placeholder="Keterangan tambahan (opsional)"
                    value={formData.keterangan}
                    onChange={(e) =>
                      setFormData({ ...formData, keterangan: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  type="submit"
                  className="bg-gradient-to-r from-red-700 to-red-800 hover:from-red-800 hover:to-red-900"
                >
                  Simpan Absensi
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsFormOpen(false);
                    setGpsState({
                      isChecking: false,
                      latitude: null,
                      longitude: null,
                      distance: null,
                      isWithinRange: false,
                      error: "",
                      retryAttempt: 0,
                      currentStrategy: "",
                    });
                  }}
                >
                  Batal
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Live Clock Display */}
      <Card className="bg-gradient-to-r from-red-50 to-red-100 border-red-200">
        <CardContent className="py-6">
          <div className="flex items-center justify-center gap-4 flex-wrap">
            <div className="flex items-center gap-2 text-red-900">
              <CalendarCheck className="w-6 h-6" />
              <span className="text-2xl font-bold">
                {currentDateTime.toLocaleDateString("id-ID", { 
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric"
                })}
              </span>
            </div>
            <div className="h-8 w-px bg-red-300" />
            <div className="flex items-center gap-2 text-red-900">
              <Clock className="w-6 h-6" />
              <span className="text-3xl font-bold tabular-nums">
                {currentDateTime.toLocaleTimeString("id-ID", {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit"
                })} WIB
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Statistik Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Hadir</p>
                <p className="text-3xl font-bold text-green-600">{totalHadir}</p>
              </div>
              <CheckCircle className="w-12 h-12 text-green-600 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Izin</p>
                <p className="text-3xl font-bold text-blue-600">{totalIzin}</p>
              </div>
              <AlertCircle className="w-12 h-12 text-blue-600 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Sakit</p>
                <p className="text-3xl font-bold text-yellow-600">{totalSakit}</p>
              </div>
              <AlertCircle className="w-12 h-12 text-yellow-600 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Alpha</p>
                <p className="text-3xl font-bold text-red-600">{totalAlpha}</p>
              </div>
              <XCircle className="w-12 h-12 text-red-600 opacity-20" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Filter Data Absensi
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="filterKategori">Filter Kategori</Label>
              <select
                id="filterKategori"
                value={filterKategori}
                onChange={(e) => setFilterKategori(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                <option value="Semua">Semua Kategori</option>
                <option value="10M Air Pistol">10M Air Pistol</option>
                <option value="10M Air Rifle">10M Air Rifle</option>
                <option value="OutDoor">OutDoor</option>
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="filterStatus">Filter Status</Label>
              <select
                id="filterStatus"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                <option value="Semua">Semua Status</option>
                <option value="Hadir">Hadir</option>
                <option value="Izin">Izin</option>
                <option value="Sakit">Sakit</option>
                <option value="Alpha">Alpha</option>
              </select>
            </div>

            <div className="flex items-end">
              <Button
                onClick={() => {
                  setFilterKategori("Semua");
                  setFilterStatus("Semua");
                }}
                variant="outline"
                className="w-full"
              >
                Reset Filter
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabel Absensi */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Daftar Absensi ({filteredAbsensi.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">No</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Nama Atlet</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Tanggal</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Waktu</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Kategori</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Keterangan</th>
                  {isAdmin && (
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Aksi</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {filteredAbsensi.length === 0 ? (
                  <tr>
                    <td colSpan={isAdmin ? 8 : 7} className="px-4 py-8 text-center text-gray-500">
                      Belum ada data absensi
                    </td>
                  </tr>
                ) : (
                  filteredAbsensi
                    .slice()
                    .reverse()
                    .map((absensi, index) => (
                      <tr key={absensi.id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm text-gray-700">
                          {filteredAbsensi.length - index}
                        </td>
                        <td className="px-4 py-3 text-sm font-medium text-gray-900">
                          {absensi.namaAtlet}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-700">
                          {absensi.tanggal}
                          <br />
                          <span className="text-xs text-gray-500">
                            ({getNamaHari(absensi.tanggal)})
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-700">{absensi.waktu}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            {getStatusIcon(absensi.status)}
                            <span className={getStatusBadge(absensi.status)}>
                              {absensi.status}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-700">{absensi.kategori}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {absensi.keterangan || "-"}
                        </td>
                        {isAdmin && (
                          <td className="px-4 py-3">
                            <Button
                              onClick={() => handleDelete(absensi.id)}
                              variant="ghost"
                              size="sm"
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </td>
                        )}
                      </tr>
                    ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Rekapan Section */}
      {isAdmin && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Download className="w-5 h-5" />
                Rekapan Absensi
              </CardTitle>
              <Button
                onClick={() => setIsRekapOpen(!isRekapOpen)}
                variant="outline"
              >
                {isRekapOpen ? "Tutup" : "Buka"} Rekapan
              </Button>
            </div>
          </CardHeader>

          {isRekapOpen && (
            <CardContent>
              <div className="space-y-6">
                {/* Filter Rekapan */}
                <div className="grid md:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
                  <div className="space-y-2">
                    <Label htmlFor="rekapBulan">Bulan</Label>
                    <select
                      id="rekapBulan"
                      value={rekapFilter.bulan}
                      onChange={(e) =>
                        setRekapFilter({
                          ...rekapFilter,
                          bulan: parseInt(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                    >
                      {[
                        "Januari", "Februari", "Maret", "April", "Mei", "Juni",
                        "Juli", "Agustus", "September", "Oktober", "November", "Desember"
                      ].map((bulan, index) => (
                        <option key={index} value={index + 1}>
                          {bulan}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="rekapTahun">Tahun</Label>
                    <Input
                      id="rekapTahun"
                      type="number"
                      value={rekapFilter.tahun}
                      onChange={(e) =>
                        setRekapFilter({
                          ...rekapFilter,
                          tahun: parseInt(e.target.value),
                        })
                      }
                      min="2020"
                      max="2100"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="tanggalMulai">Tanggal Mulai (Opsional)</Label>
                    <Input
                      id="tanggalMulai"
                      type="date"
                      value={rekapFilter.tanggalMulai}
                      onChange={(e) =>
                        setRekapFilter({
                          ...rekapFilter,
                          tanggalMulai: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="tanggalAkhir">Tanggal Akhir (Opsional)</Label>
                    <Input
                      id="tanggalAkhir"
                      type="date"
                      value={rekapFilter.tanggalAkhir}
                      onChange={(e) =>
                        setRekapFilter({
                          ...rekapFilter,
                          tanggalAkhir: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                {/* Statistik Rekapan */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                    <p className="text-sm text-green-700 font-medium">Hadir</p>
                    <p className="text-2xl font-bold text-green-900">{rekapHadir}</p>
                  </div>
                  <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <p className="text-sm text-blue-700 font-medium">Izin</p>
                    <p className="text-2xl font-bold text-blue-900">{rekapIzin}</p>
                  </div>
                  <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                    <p className="text-sm text-yellow-700 font-medium">Sakit</p>
                    <p className="text-2xl font-bold text-yellow-900">{rekapSakit}</p>
                  </div>
                  <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                    <p className="text-sm text-red-700 font-medium">Alpha</p>
                    <p className="text-2xl font-bold text-red-900">{rekapAlpha}</p>
                  </div>
                  <div className="p-4 bg-gray-100 rounded-lg border border-gray-300">
                    <p className="text-sm text-gray-700 font-medium">Total</p>
                    <p className="text-2xl font-bold text-gray-900">{rekapData.length}</p>
                  </div>
                </div>

                {/* Tombol Download */}
                <div className="flex gap-3">
                  <Button
                    onClick={handleDownloadCSV}
                    className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 flex-1"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Download CSV
                  </Button>
                  <Button
                    onClick={handleDownloadPDF}
                    className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 flex-1"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Download PDF
                  </Button>
                </div>
              </div>
            </CardContent>
          )}
        </Card>
      )}
    </div>
  );
}