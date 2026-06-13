import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";
import { useSkor } from "../context/SkorContext";
import { useAtlet } from "../context/AtletContext";
import { Download, Search, TrendingUp, Target, Award, Calendar, ChevronLeft, ChevronRight, FileText } from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import logoPerbakin from "figma:asset/f60abb40fe70c89f7183b611f4da423b29b853ca.png";

type FilterType = "tanggal" | "bulan" | "tahun";

export function RekapanMonitoring() {
  const { skorList } = useSkor();
  const { atletList } = useAtlet();
  
  // Helper function untuk mendapatkan tanggal lokal dalam format YYYY-MM-DD
  const getTodayLocalDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Helper function untuk mendapatkan bulan lokal dalam format YYYY-MM
  const getTodayLocalMonth = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
  };
  
  // Filter states
  const [filterType, setFilterType] = useState<FilterType>("bulan");
  const [selectedDate, setSelectedDate] = useState(getTodayLocalDate());
  const [selectedMonth, setSelectedMonth] = useState(getTodayLocalMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
  const [selectedKategori, setSelectedKategori] = useState<"all" | "10M Air Pistol" | "10M Air Rifle" | "OutDoor">("all");
  const [selectedAtlet, setSelectedAtlet] = useState<string>("all");
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 50;

  // Filter data
  const filteredData = useMemo(() => {
    if (skorList.length === 0) return [];
    
    return skorList.filter(skor => {
      // Filter kategori
      if (selectedKategori !== "all" && skor.kategori !== selectedKategori) {
        return false;
      }
      
      // Filter atlet
      if (selectedAtlet !== "all" && skor.atletId !== selectedAtlet) {
        return false;
      }
      
      // Filter tanggal
      const skorDate = skor.tanggal.split('T')[0];
      
      if (filterType === "tanggal") {
        return skorDate === selectedDate;
      } else if (filterType === "bulan") {
        return skorDate.slice(0, 7) === selectedMonth;
      } else if (filterType === "tahun") {
        return skorDate.slice(0, 4) === selectedYear;
      }
      
      return false;
    });
  }, [skorList, filterType, selectedDate, selectedMonth, selectedYear, selectedKategori, selectedAtlet]);

  // Sort data by date
  const sortedData = useMemo(() => {
    return [...filteredData].sort((a, b) => 
      new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime()
    );
  }, [filteredData]);

  // Statistics
  const statistics = useMemo(() => {
    if (filteredData.length === 0) {
      return {
        totalSesi: 0,
        rataRata: 0,
        skorTertinggi: 0,
        skorTerendah: 0,
        totalPistol: 0,
        totalRifle: 0,
      };
    }

    const pistolData = filteredData.filter(s => s.kategori === "10M Air Pistol");
    const rifleData = filteredData.filter(s => s.kategori === "10M Air Rifle");
    const allSkors = filteredData.map(s => s.skor).filter(s => !isNaN(s));

    if (allSkors.length === 0) {
      return {
        totalSesi: filteredData.length,
        rataRata: 0,
        skorTertinggi: 0,
        skorTerendah: 0,
        totalPistol: pistolData.length,
        totalRifle: rifleData.length,
      };
    }

    return {
      totalSesi: filteredData.length,
      rataRata: Math.round(allSkors.reduce((a, b) => a + b, 0) / allSkors.length),
      skorTertinggi: Math.max(...allSkors),
      skorTerendah: Math.min(...allSkors),
      totalPistol: pistolData.length,
      totalRifle: rifleData.length,
    };
  }, [filteredData]);

  // Athlete summary
  const athleteSummary = useMemo(() => {
    const summary = new Map<string, {
      namaAtlet: string;
      totalSesi: number;
      totalSkor: number;
      rataRata: number;
      skorTertinggi: number;
      pistol: number;
      rifle: number;
    }>();

    filteredData.forEach(skor => {
      const validSkor = !isNaN(skor.skor) ? skor.skor : 0;
      const key = skor.atletId || skor.namaAtlet;
      
      if (!summary.has(key)) {
        summary.set(key, {
          namaAtlet: skor.namaAtlet,
          totalSesi: 0,
          totalSkor: 0,
          rataRata: 0,
          skorTertinggi: 0,
          pistol: 0,
          rifle: 0,
        });
      }

      const data = summary.get(key)!;
      data.totalSesi += 1;
      data.totalSkor += validSkor;
      data.skorTertinggi = Math.max(data.skorTertinggi, validSkor);
      
      if (skor.kategori === "10M Air Pistol") data.pistol += 1;
      if (skor.kategori === "10M Air Rifle") data.rifle += 1;
    });

    return Array.from(summary.values()).map(athlete => ({
      ...athlete,
      rataRata: athlete.totalSesi > 0 ? Math.round(athlete.totalSkor / athlete.totalSesi) : 0
    })).sort((a, b) => b.skorTertinggi - a.skorTertinggi);
  }, [filteredData]);

  // Export CSV
  const handleExportCSV = () => {
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Tanggal,Nama Atlet,Kategori,Skor\n";
    
    filteredData.forEach(skor => {
      const date = new Date(skor.tanggal).toLocaleDateString('id-ID');
      csvContent += `${date},${skor.namaAtlet},${skor.kategori},${skor.skor}\n`;
    });

    csvContent += "\n\nRINGKASAN STATISTIK\n";
    csvContent += `Total Sesi Latihan,${statistics.totalSesi}\n`;
    csvContent += `Rata-rata Skor,${statistics.rataRata}\n`;
    csvContent += `Skor Tertinggi,${statistics.skorTertinggi}\n`;
    csvContent += `Skor Terendah,${statistics.skorTerendah}\n`;
    csvContent += `Total Sesi Pistol,${statistics.totalPistol}\n`;
    csvContent += `Total Sesi Rifle,${statistics.totalRifle}\n`;

    csvContent += "\n\nRINGKASAN PER ATLET\n";
    csvContent += "Nama Atlet,Total Sesi,Rata-rata,Skor Tertinggi,Pistol,Rifle\n";
    athleteSummary.forEach(athlete => {
      csvContent += `${athlete.namaAtlet},${athlete.totalSesi},${athlete.rataRata},${athlete.skorTertinggi},${athlete.pistol},${athlete.rifle}\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `rekapan_monitoring_${filterType}_${selectedDate || selectedMonth || selectedYear}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export PDF
  const handleExportPDF = async () => {
    const doc = new jsPDF();
    
    // Load and add logo
    try {
      const img = new Image();
      img.src = logoPerbakin;
      
      // Wait for image to load
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });
      
      // Add logo to PDF (left side, size 25x25)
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
    doc.text("REKAPAN MONITORING LATIHAN", 105, 46, { align: "center" });
    
    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");
    const filterLabel = getFilterLabel();
    doc.text(`Periode: ${filterLabel}`, 105, 52, { align: "center" });
    
    if (selectedKategori !== "all") {
      doc.text(`Kategori: ${selectedKategori}`, 105, 58, { align: "center" });
    }
    
    if (selectedAtlet !== "all") {
      const atletName = atletList.find(a => a.id === selectedAtlet)?.nama;
      doc.text(`Atlet: ${atletName}`, 105, selectedKategori !== "all" ? 64 : 58, { align: "center" });
    }
    
    // === STATISTIK SECTION ===
    const startYStats = selectedKategori !== "all" || selectedAtlet !== "all" ? 72 : 66;
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text("STATISTIK LATIHAN", 14, startYStats);
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    
    // Statistik dalam format grid 2 kolom
    const col1X = 14;
    const col2X = 110;
    const lineHeight = 6;
    let currentY = startYStats + 6;
    
    doc.text(`Total Sesi Latihan`, col1X, currentY);
    doc.text(`: ${statistics.totalSesi}`, col1X + 40, currentY);
    
    doc.text(`Rata-rata Skor`, col2X, currentY);
    doc.text(`: ${statistics.rataRata}`, col2X + 40, currentY);
    currentY += lineHeight;
    
    doc.text(`Skor Tertinggi`, col1X, currentY);
    doc.text(`: ${statistics.skorTertinggi}`, col1X + 40, currentY);
    
    doc.text(`Skor Terendah`, col2X, currentY);
    doc.text(`: ${statistics.skorTerendah || '-'}`, col2X + 40, currentY);
    currentY += lineHeight;
    
    doc.text(`Total Sesi Pistol`, col1X, currentY);
    doc.text(`: ${statistics.totalPistol}`, col1X + 40, currentY);
    
    doc.text(`Total Sesi Rifle`, col2X, currentY);
    doc.text(`: ${statistics.totalRifle}`, col2X + 40, currentY);
    currentY += lineHeight;
    
    // === RINGKASAN PER ATLET TABLE ===
    const tableStartY = currentY + 6;
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text("RINGKASAN PER ATLET", 14, tableStartY);
    
    const athleteTableData = athleteSummary.map((athlete, index) => [
      index + 1,
      athlete.namaAtlet,
      athlete.totalSesi,
      athlete.rataRata,
      athlete.skorTertinggi,
      athlete.pistol,
      athlete.rifle
    ]);
    
    autoTable(doc, {
      startY: tableStartY + 4,
      head: [['No', 'Nama Atlet', 'Total Sesi', 'Rata-rata', 'Tertinggi', 'Pistol', 'Rifle']],
      body: athleteTableData,
      theme: 'grid',
      styles: { 
        fontSize: 9,
        cellPadding: 2
      },
      headStyles: {
        fillColor: [220, 38, 38], // Red-600
        textColor: [255, 255, 255],
        fontStyle: 'bold'
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 15 },
        1: { cellWidth: 60 },
        2: { halign: 'center', cellWidth: 25 },
        3: { halign: 'center', cellWidth: 25 },
        4: { halign: 'center', cellWidth: 25 },
        5: { halign: 'center', cellWidth: 20 },
        6: { halign: 'center', cellWidth: 20 }
      }
    });
    
    // === DATA DETAIL TABLE ===
    // Add new page if needed
    const afterAthleteTable = (doc as any).lastAutoTable.finalY;
    if (afterAthleteTable > 240) {
      doc.addPage();
      currentY = 20;
    } else {
      currentY = afterAthleteTable + 10;
    }
    
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text("DATA DETAIL LATIHAN", 14, currentY);
    
    const detailTableData = filteredData.map((skor, index) => [
      index + 1,
      new Date(skor.tanggal).toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }),
      skor.namaAtlet,
      skor.kategori,
      !isNaN(skor.skor) ? skor.skor : '-'
    ]);
    
    autoTable(doc, {
      startY: currentY + 4,
      head: [['No', 'Tanggal', 'Nama Atlet', 'Kategori', 'Skor']],
      body: detailTableData,
      theme: 'grid',
      styles: { 
        fontSize: 8,
        cellPadding: 2
      },
      headStyles: {
        fillColor: [220, 38, 38], // Red-600
        textColor: [255, 255, 255],
        fontStyle: 'bold'
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 15 },
        1: { cellWidth: 40 },
        2: { cellWidth: 60 },
        3: { cellWidth: 40 },
        4: { halign: 'center', cellWidth: 25 }
      }
    });
    
    // Save PDF
    const fileName = `Rekapan_Monitoring_${filterType}_${selectedDate || selectedMonth || selectedYear}.pdf`;
    doc.save(fileName);
  };

  // Get filter label
  const getFilterLabel = () => {
    if (filterType === "tanggal") {
      return new Date(selectedDate).toLocaleDateString('id-ID', { 
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
      });
    } else if (filterType === "bulan") {
      return new Date(selectedMonth + "-01").toLocaleDateString('id-ID', { 
        year: 'numeric', month: 'long' 
      });
    } else {
      return `Tahun ${selectedYear}`;
    }
  };

  // Pagination
  const totalPages = Math.ceil(sortedData.length / itemsPerPage);
  const currentData = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedData.slice(start, start + itemsPerPage);
  }, [currentPage, sortedData]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-red-700 to-gray-900 bg-clip-text text-transparent">
            Rekapan Monitoring
          </h1>
          <p className="text-gray-600 mt-1">Laporan hasil monitoring latihan atlet</p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={handleExportCSV}
            disabled={filteredData.length === 0}
            className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800"
          >
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
          <Button
            onClick={handleExportPDF}
            disabled={filteredData.length === 0}
            className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800"
          >
            <FileText className="w-4 h-4 mr-2" />
            Export PDF
          </Button>
        </div>
      </div>

      {/* Filter Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="w-5 h-5" />
            Filter Pencarian
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Tipe Filter - Button Group */}
          <div className="space-y-2">
            <Label>Tipe Filter</Label>
            <div className="flex flex-col sm:flex-row gap-2">
              <Button
                type="button"
                onClick={() => {
                  setFilterType("tanggal");
                  setCurrentPage(1);
                }}
                variant={filterType === "tanggal" ? "default" : "outline"}
                className={`flex-1 ${filterType === "tanggal" 
                  ? "bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white" 
                  : "hover:bg-red-50 hover:text-red-700 hover:border-red-300"}`}
              >
                📅 Per Tanggal
              </Button>
              <Button
                type="button"
                onClick={() => {
                  setFilterType("bulan");
                  setCurrentPage(1);
                }}
                variant={filterType === "bulan" ? "default" : "outline"}
                className={`flex-1 ${filterType === "bulan" 
                  ? "bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white" 
                  : "hover:bg-red-50 hover:text-red-700 hover:border-red-300"}`}
              >
                📆 Per Bulan
              </Button>
              <Button
                type="button"
                onClick={() => {
                  setFilterType("tahun");
                  setCurrentPage(1);
                }}
                variant={filterType === "tahun" ? "default" : "outline"}
                className={`flex-1 ${filterType === "tahun" 
                  ? "bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white" 
                  : "hover:bg-red-50 hover:text-red-700 hover:border-red-300"}`}
              >
                📊 Per Tahun
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">

            {/* Date/Month/Year Input */}
            {filterType === "tanggal" && (
              <div className="space-y-2">
                <Label>Pilih Tanggal</Label>
                <Input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => {
                    setSelectedDate(e.target.value);
                    setCurrentPage(1);
                  }}
                />
              </div>
            )}

            {filterType === "bulan" && (
              <div className="space-y-2">
                <Label>Pilih Bulan</Label>
                <Input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => {
                    setSelectedMonth(e.target.value);
                    setCurrentPage(1);
                  }}
                />
              </div>
            )}

            {filterType === "tahun" && (
              <div className="space-y-2">
                <Label>Pilih Tahun</Label>
                <Input
                  type="number"
                  value={selectedYear}
                  onChange={(e) => {
                    setSelectedYear(e.target.value);
                    setCurrentPage(1);
                  }}
                  min="2000"
                  max="2100"
                />
              </div>
            )}

            {/* Kategori Filter */}
            <div className="space-y-2">
              <Label>Kategori</Label>
              <select
                value={selectedKategori}
                onChange={(e) => {
                  setSelectedKategori(e.target.value as "all" | "10M Air Pistol" | "10M Air Rifle" | "OutDoor");
                  setCurrentPage(1);
                }}
                className="flex h-9 w-full items-center justify-between rounded-md border border-input bg-white px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="all">Semua Kategori</option>
                <option value="10M Air Pistol">10M Air Pistol</option>
                <option value="10M Air Rifle">10M Air Rifle</option>
                <option value="OutDoor">OutDoor</option>
              </select>
            </div>

            {/* Atlet Filter */}
            <div className="space-y-2">
              <Label>Atlet</Label>
              <select
                value={selectedAtlet}
                onChange={(e) => {
                  setSelectedAtlet(e.target.value);
                  setCurrentPage(1);
                }}
                className="flex h-9 w-full items-center justify-between rounded-md border border-input bg-white px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="all">Semua Atlet</option>
                {atletList.map(atlet => (
                  <option key={atlet.id} value={atlet.id}>
                    {atlet.nama}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Current Filter Display */}
          <div className="flex items-center gap-2 p-3 bg-gradient-to-r from-red-50 to-gray-100 rounded-lg border border-red-200">
            <Calendar className="w-5 h-5 text-red-700" />
            <span className="font-semibold text-gray-700">
              Menampilkan data: {getFilterLabel()}
              {selectedKategori !== "all" && ` - ${selectedKategori}`}
              {selectedAtlet !== "all" && ` - ${atletList.find(a => a.id === selectedAtlet)?.nama}`}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Statistics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <Target className="w-8 h-8 mx-auto mb-2 text-blue-600" />
              <div className="text-2xl font-bold text-gray-900">{statistics.totalSesi}</div>
              <div className="text-xs text-gray-600 mt-1">Total Sesi</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <TrendingUp className="w-8 h-8 mx-auto mb-2 text-green-600" />
              <div className="text-2xl font-bold text-gray-900">{statistics.rataRata}</div>
              <div className="text-xs text-gray-600 mt-1">Rata-rata</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <Award className="w-8 h-8 mx-auto mb-2 text-yellow-600" />
              <div className="text-2xl font-bold text-gray-900">{statistics.skorTertinggi}</div>
              <div className="text-xs text-gray-600 mt-1">Tertinggi</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <TrendingUp className="w-8 h-8 mx-auto mb-2 text-red-600 rotate-180" />
              <div className="text-2xl font-bold text-gray-900">{statistics.skorTerendah || '-'}</div>
              <div className="text-xs text-gray-600 mt-1">Terendah</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="text-2xl font-bold mx-auto mb-2 text-purple-600">🔫</div>
              <div className="text-2xl font-bold text-gray-900">{statistics.totalPistol}</div>
              <div className="text-xs text-gray-600 mt-1">Sesi Pistol</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="text-2xl font-bold mx-auto mb-2 text-orange-600">🎯</div>
              <div className="text-2xl font-bold text-gray-900">{statistics.totalRifle}</div>
              <div className="text-xs text-gray-600 mt-1">Sesi Rifle</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Athlete Summary Table */}
      <Card>
        <CardHeader>
          <CardTitle>Ringkasan Per Atlet</CardTitle>
        </CardHeader>
        <CardContent>
          {athleteSummary.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              Tidak ada data untuk periode yang dipilih
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[50px]">No</TableHead>
                    <TableHead>Nama Atlet</TableHead>
                    <TableHead className="text-center">Total Sesi</TableHead>
                    <TableHead className="text-center">Rata-rata</TableHead>
                    <TableHead className="text-center">Tertinggi</TableHead>
                    <TableHead className="text-center">Pistol</TableHead>
                    <TableHead className="text-center">Rifle</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {athleteSummary.map((athlete, index) => (
                    <TableRow key={index}>
                      <TableCell className="font-medium">{index + 1}</TableCell>
                      <TableCell className="font-semibold">{athlete.namaAtlet}</TableCell>
                      <TableCell className="text-center">{athlete.totalSesi}</TableCell>
                      <TableCell className="text-center font-semibold text-blue-600">
                        {athlete.rataRata}
                      </TableCell>
                      <TableCell className="text-center font-semibold text-green-600">
                        {athlete.skorTertinggi}
                      </TableCell>
                      <TableCell className="text-center">{athlete.pistol}</TableCell>
                      <TableCell className="text-center">{athlete.rifle}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Detailed Data Table */}
      <Card>
        <CardHeader>
          <CardTitle>Data Detail Latihan</CardTitle>
        </CardHeader>
        <CardContent>
          {filteredData.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              Tidak ada data untuk periode yang dipilih
            </div>
          ) : (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[50px]">No</TableHead>
                      <TableHead>Tanggal</TableHead>
                      <TableHead>Nama Atlet</TableHead>
                      <TableHead>Kategori</TableHead>
                      <TableHead className="text-center">Skor</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {currentData.map((skor, index) => {
                      const globalIndex = (currentPage - 1) * itemsPerPage + index + 1;
                      return (
                        <TableRow key={skor.id}>
                          <TableCell className="font-medium">{globalIndex}</TableCell>
                          <TableCell>
                            {new Date(skor.tanggal).toLocaleDateString('id-ID', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </TableCell>
                          <TableCell className="font-semibold">{skor.namaAtlet}</TableCell>
                          <TableCell>
                            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                              skor.kategori === "10M Air Pistol"
                                ? "bg-purple-100 text-purple-700"
                                : "bg-orange-100 text-orange-700"
                            }`}>
                              {skor.kategori}
                            </span>
                          </TableCell>
                          <TableCell className="text-center">
                            <span className="font-bold text-lg text-gray-900">
                              {!isNaN(skor.skor) ? skor.skor : '-'}
                            </span>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between">
                  <div className="text-sm text-gray-600">
                    Menampilkan {(currentPage - 1) * itemsPerPage + 1} - {Math.min(currentPage * itemsPerPage, sortedData.length)} dari {sortedData.length} data
                  </div>
                  <div className="flex gap-2">
                    <Button
                      onClick={() => setCurrentPage(currentPage - 1)}
                      disabled={currentPage === 1}
                      variant="outline"
                      size="sm"
                    >
                      <ChevronLeft className="w-4 h-4 mr-1" />
                      Sebelumnya
                    </Button>
                    <div className="flex items-center gap-2 px-3">
                      <span className="text-sm font-medium">
                        Halaman {currentPage} dari {totalPages}
                      </span>
                    </div>
                    <Button
                      onClick={() => setCurrentPage(currentPage + 1)}
                      disabled={currentPage === totalPages}
                      variant="outline"
                      size="sm"
                    >
                      Selanjutnya
                      <ChevronRight className="w-4 h-4 ml-1" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}