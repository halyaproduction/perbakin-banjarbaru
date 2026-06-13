import { useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Textarea } from "./ui/textarea";
import { UserPlus, Users, Pencil, Trash2, Lock, Unlock, AlertCircle, Search, Filter, X } from "lucide-react";
import { useAtlet, Atlet } from "../context/AtletContext";
import { useAuth } from "../context/AuthContext";

export function DataAtlet() {
  const { atletList, addAtlet, updateAtlet, deleteAtlet } = useAtlet();
  const { role, username, allowAtletEdit, setAllowAtletEdit } = useAuth();
  const isAdmin = role === "admin";
  const isAtlet = role === "atlet";

  // Helper function untuk mendapatkan tanggal lokal dalam format YYYY-MM-DD
  const getTodayLocalDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const [formData, setFormData] = useState({
    nama: "",
    tempatLahir: "",
    tanggalLahir: "",
    jenisKelamin: "Laki-laki" as "Laki-laki" | "Perempuan",
    alamat: "",
    telepon: "",
    email: "",
    tanggalDaftar: getTodayLocalDate(), // Gunakan tanggal lokal
    statusPekerjaan: "Sekolah" as "Sekolah" | "Bekerja" | "Tidak Bekerja",
    namaInstansi: "",
  });

  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // ========================================
  // SEARCH AND FILTER STATE
  // ========================================
  const [searchQuery, setSearchQuery] = useState("");
  const [filterUmurMin, setFilterUmurMin] = useState("");
  const [filterUmurMax, setFilterUmurMax] = useState("");
  const [filterTahunLahir, setFilterTahunLahir] = useState("");
  const [filterStatus, setFilterStatus] = useState<"" | "Sekolah" | "Bekerja" | "Tidak Bekerja">("");
  const [showFilters, setShowFilters] = useState(false);

  // Fungsi untuk menghitung umur dari tanggal lahir
  const hitungUmur = (tanggalLahir: string) => {
    if (!tanggalLahir) return "";
    
    const birthDate = new Date(tanggalLahir);
    const today = new Date();
    
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    // Jika belum ulang tahun di tahun ini, kurangi 1
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    
    return age.toString();
  };

  // Fungsi untuk format tanggal ke bahasa Indonesia
  const formatTanggal = (tanggal: string) => {
    if (!tanggal) return "";
    
    const date = new Date(tanggal);
    const bulan = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    
    const hari = date.getDate();
    const namaBulan = bulan[date.getMonth()];
    const tahun = date.getFullYear();
    
    return `${hari} ${namaBulan} ${tahun}`;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (isEditing && editingId) {
      // Update existing athlete
      updateAtlet(editingId, { 
        id: editingId, 
        ...formData,
      } as Atlet);
      setIsEditing(false);
      setEditingId(null);
    } else {
      // Add new athlete - auto set tanggalDaftar ke hari ini jika kosong
      const newAtlet: Atlet = {
        id: Date.now().toString(),
        ...formData,
        // Pastikan tanggalDaftar terisi (default hari ini jika belum terisi)
        tanggalDaftar: formData.tanggalDaftar || getTodayLocalDate(),
      } as Atlet;
      addAtlet(newAtlet);
    }

    // Reset form
    setFormData({
      nama: "",
      tempatLahir: "",
      tanggalLahir: "",
      jenisKelamin: "Laki-laki" as "Laki-laki" | "Perempuan",
      alamat: "",
      telepon: "",
      email: "",
      tanggalDaftar: getTodayLocalDate(),
      statusPekerjaan: "Sekolah" as "Sekolah" | "Bekerja" | "Tidak Bekerja",
      namaInstansi: "",
    });
  };

  const handleEdit = (atlet: Atlet) => {
    // Admin selalu bisa edit
    // Atlet hanya bisa edit jika allowAtletEdit aktif (SEMUA BIODATA, tidak ada validasi username)
    if (!isAdmin) {
      if (!allowAtletEdit) {
        alert("⚠️ Fitur edit belum diaktifkan oleh Admin!");
        return;
      }
      // REMOVED: Username matching validation - atlet bisa edit semua biodata
    }
    
    setFormData({
      nama: atlet.nama,
      tempatLahir: atlet.tempatLahir,
      tanggalLahir: atlet.tanggalLahir,
      jenisKelamin: atlet.jenisKelamin,
      alamat: atlet.alamat,
      telepon: atlet.telepon,
      email: atlet.email,
      tanggalDaftar: atlet.tanggalDaftar,
      statusPekerjaan: atlet.statusPekerjaan,
      namaInstansi: atlet.namaInstansi,
    });
    setIsEditing(true);
    setEditingId(atlet.id);
  };

  const handleDelete = (id: string) => {
    if (confirm("Apakah Anda yakin ingin menghapus data atlet ini?")) {
      deleteAtlet(id);
    }
  };

  const handleCancel = () => {
    setFormData({
      nama: "",
      tempatLahir: "",
      tanggalLahir: "",
      jenisKelamin: "Laki-laki" as "Laki-laki" | "Perempuan",
      alamat: "",
      telepon: "",
      email: "",
      tanggalDaftar: getTodayLocalDate(),
      statusPekerjaan: "Sekolah" as "Sekolah" | "Bekerja" | "Tidak Bekerja",
      namaInstansi: "",
    });
    setIsEditing(false);
    setEditingId(null);
  };

  // Check apakah atlet bisa edit (hanya biodata mereka sendiri)
  const canAtletEdit = (atlet: Atlet) => {
    return isAtlet && allowAtletEdit && atlet.nama === username;
  };

  // ========================================
  // FILTER AND SEARCH LOGIC
  // ========================================
  const filteredAtletList = atletList.filter((atlet) => {
    // 1. SEARCH (berlaku untuk Admin dan Atlet)
    const searchLower = searchQuery.toLowerCase();
    const matchesSearch = 
      atlet.nama.toLowerCase().includes(searchLower) ||
      atlet.tempatLahir.toLowerCase().includes(searchLower) ||
      atlet.alamat.toLowerCase().includes(searchLower) ||
      atlet.telepon.includes(searchQuery) ||
      atlet.email.toLowerCase().includes(searchLower) ||
      (atlet.namaInstansi && atlet.namaInstansi.toLowerCase().includes(searchLower));

    // Jika user adalah Atlet, hanya return search result
    if (isAtlet) {
      return matchesSearch;
    }

    // 2. FILTER (hanya untuk Admin)
    if (!isAdmin) {
      return matchesSearch;
    }

    // Filter by Umur (range)
    if (filterUmurMin || filterUmurMax) {
      const umur = parseInt(hitungUmur(atlet.tanggalLahir));
      if (filterUmurMin && umur < parseInt(filterUmurMin)) return false;
      if (filterUmurMax && umur > parseInt(filterUmurMax)) return false;
    }

    // Filter by Tahun Lahir
    if (filterTahunLahir) {
      if (!atlet.tanggalLahir) return false;
      const tahunLahir = new Date(atlet.tanggalLahir).getFullYear().toString();
      if (tahunLahir !== filterTahunLahir) return false;
    }

    // Filter by Status
    if (filterStatus && atlet.statusPekerjaan !== filterStatus) {
      return false;
    }

    return matchesSearch;
  });

  // Function to clear all filters
  const clearFilters = () => {
    setSearchQuery("");
    setFilterUmurMin("");
    setFilterUmurMax("");
    setFilterTahunLahir("");
    setFilterStatus("");
  };

  // Check if any filter is active
  const hasActiveFilters = searchQuery || filterUmurMin || filterUmurMax || filterTahunLahir || filterStatus;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-800 mb-2">Data Atlet</h2>
          <p className="text-gray-600">Kelola data atlet PERBAKIN Banjarbaru</p>
        </div>
        
        {/* Toggle Button untuk Admin */}
        {isAdmin && (
          <Card className="inline-block">
            <CardContent className="pt-6 pb-4 px-4">
              <div className="flex items-center gap-3">
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-gray-700">
                    Izinkan Atlet Edit Biodata Mereka
                  </span>
                  <span className="text-xs text-gray-500">
                    {allowAtletEdit 
                      ? "Atlet dapat mengedit biodata mereka sendiri" 
                      : "Hanya Admin yang dapat mengedit biodata"}
                  </span>
                  <span className="text-xs text-orange-600 font-medium mt-1">
                    ⚠️ Tidak mempengaruhi Admin
                  </span>
                </div>
                <Button
                  onClick={() => {
                    const newValue = !allowAtletEdit;
                    setAllowAtletEdit(newValue);
                    console.log(`🔄 Admin mengubah allowAtletEdit: ${newValue ? 'AKTIF' : 'NONAKTIF'}`);
                  }}
                  className={`${
                    allowAtletEdit
                      ? "bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800"
                      : "bg-gradient-to-r from-gray-500 to-gray-600 hover:from-gray-600 hover:to-gray-700"
                  }`}
                >
                  {allowAtletEdit ? (
                    <>
                      <Unlock className="w-4 h-4 mr-2" />
                      Aktif
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4 mr-2" />
                      Nonaktif
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Info Banner untuk Atlet */}
      {isAtlet && (
        <Card className={`border-2 ${allowAtletEdit ? "border-green-500 bg-green-50" : "border-orange-500 bg-orange-50"}`}>
          <CardContent className="pt-6 pb-4">
            <div className="flex items-start gap-3">
              {allowAtletEdit ? (
                <>
                  <Unlock className="w-6 h-6 text-green-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-green-900 mb-1">
                      ✅ Anda Dapat Mengedit Biodata Anda
                    </h4>
                    <p className="text-sm text-green-700 mb-2">
                      Admin telah mengaktifkan fitur edit biodata. Anda sekarang dapat mengedit biodata Anda sendiri yang sudah terdaftar.
                    </p>
                    <p className="text-xs text-green-600 bg-green-100 inline-block px-2 py-1 rounded">
                      💡 Cari biodata Anda di daftar di bawah, lalu klik tombol "Edit Biodata Saya"
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <AlertCircle className="w-6 h-6 text-orange-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-orange-900 mb-1">
                      🔒 Fitur Edit Biodata Belum Diaktifkan
                    </h4>
                    <p className="text-sm text-orange-700">
                      Fitur edit biodata belum diaktifkan oleh Admin. Hubungi Admin jika Anda perlu mengubah biodata Anda yang sudah terdaftar.
                    </p>
                  </div>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Info Banner untuk Admin */}
      {isAdmin && (
        <Card className="border-2 border-blue-500 bg-blue-50">
          <CardContent className="pt-6 pb-4">
            <div className="flex items-start gap-3">
              <Users className="w-6 h-6 text-blue-600 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="font-semibold text-blue-900 mb-1">
                  ℹ️ Informasi untuk Admin
                </h4>
                <div className="text-sm text-blue-700 space-y-1">
                  <p>• <strong>Toggle "Izinkan Edit Biodata"</strong> hanya mempengaruhi atlet yang sudah terdaftar untuk mengedit biodata mereka sendiri</p>
                  <p>• Sebagai Admin, Anda <strong>selalu memiliki akses penuh</strong> untuk tambah, edit, dan hapus semua data atlet</p>
                  <p>• Form "Tambah Atlet Baru" tersedia untuk semua user</p>
                  <p className="pt-2 border-t border-blue-300 mt-2">
                    • <strong>Tanggal Daftar:</strong> Admin dapat mengubah tanggal daftar, sedangkan Atlet hanya bisa melihat (read-only)
                  </p>
                  <p>
                    • Sistem <strong>Auto-Alpha</strong> mulai berlaku H+1 setelah tanggal daftar
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Form Section - Untuk semua user */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserPlus className="w-5 h-5" />
                {isEditing ? "Edit Atlet" : "Tambah Atlet Baru"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="nama">Nama Lengkap</Label>
                  <Input
                    id="nama"
                    type="text"
                    placeholder="Masukkan nama lengkap"
                    value={formData.nama}
                    onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                    required
                    disabled={isEditing}
                    className={isEditing ? "bg-gray-100 cursor-not-allowed" : ""}
                  />
                  {isEditing && (
                    <p className="text-xs text-gray-500">Nama tidak dapat diubah saat edit</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="tempatLahir">Tempat Lahir</Label>
                  <Input
                    id="tempatLahir"
                    type="text"
                    placeholder="Masukkan tempat lahir"
                    value={formData.tempatLahir}
                    onChange={(e) => setFormData({ ...formData, tempatLahir: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="tanggalLahir">Tanggal Lahir</Label>
                  <Input
                    id="tanggalLahir"
                    type="date"
                    value={formData.tanggalLahir}
                    onChange={(e) => setFormData({ ...formData, tanggalLahir: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="jenisKelamin">Jenis Kelamin</Label>
                  <select
                    id="jenisKelamin"
                    value={formData.jenisKelamin}
                    onChange={(e) => setFormData({ ...formData, jenisKelamin: e.target.value as "Laki-laki" | "Perempuan" })}
                    className="h-9 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    required
                  >
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="alamat">Alamat</Label>
                  <Textarea
                    id="alamat"
                    placeholder="Masukkan alamat"
                    value={formData.alamat}
                    onChange={(e) => setFormData({ ...formData, alamat: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="telepon">Telepon</Label>
                  <Input
                    id="telepon"
                    type="text"
                    placeholder="Masukkan telepon"
                    value={formData.telepon}
                    onChange={(e) => setFormData({ ...formData, telepon: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="Masukkan email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="statusPekerjaan">Status</Label>
                  <select
                    id="statusPekerjaan"
                    value={formData.statusPekerjaan}
                    onChange={(e) => {
                      const newStatus = e.target.value as "Sekolah" | "Bekerja" | "Tidak Bekerja";
                      setFormData({ 
                        ...formData, 
                        statusPekerjaan: newStatus,
                        // Clear instansi jika "Tidak Bekerja"
                        namaInstansi: newStatus === "Tidak Bekerja" ? "" : formData.namaInstansi
                      });
                    }}
                    className="h-9 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    required
                  >
                    <option value="Sekolah">Sekolah</option>
                    <option value="Bekerja">Bekerja</option>
                    <option value="Tidak Bekerja">Tidak Bekerja</option>
                  </select>
                </div>

                {/* Hanya tampilkan field instansi jika bukan "Tidak Bekerja" */}
                {formData.statusPekerjaan !== "Tidak Bekerja" && (
                  <div className="space-y-2">
                    <Label htmlFor="namaInstansi">
                      {formData.statusPekerjaan === "Sekolah" 
                        ? "Nama Sekolah" 
                        : "Nama Perusahaan/Instansi"}
                    </Label>
                    <Input
                      id="namaInstansi"
                      type="text"
                      placeholder={
                        formData.statusPekerjaan === "Sekolah" 
                          ? "Contoh: SMK Negeri 1 Banjarbaru" 
                          : "Contoh: PT. Indocement Karya Prima"
                      }
                      value={formData.namaInstansi}
                      onChange={(e) => setFormData({ ...formData, namaInstansi: e.target.value })}
                      required
                    />
                  </div>
                )}

                {/* Tanggal Daftar - Tampilkan untuk semua, tapi hanya Admin yang bisa edit */}
                <div className="space-y-2">
                  <Label htmlFor="tanggalDaftar">Tanggal Daftar</Label>
                  <Input
                    id="tanggalDaftar"
                    type="date"
                    value={formData.tanggalDaftar}
                    onChange={(e) => setFormData({ ...formData, tanggalDaftar: e.target.value })}
                    disabled={!isAdmin}
                    className={!isAdmin ? "bg-gray-100 cursor-not-allowed" : ""}
                    required
                  />
                  {isAdmin ? (
                    <p className="text-xs text-blue-600">
                      🔓 Sebagai Admin, Anda dapat mengubah tanggal daftar (Auto-Alpha berlaku H+1 dari tanggal ini)
                    </p>
                  ) : null}
                </div>

                <div className="flex gap-2">
                  <Button type="submit" className="flex-1 bg-gradient-to-r from-red-700 to-gray-900 hover:from-red-800 hover:to-black">
                    {isEditing ? "Update" : "Tambah"}
                  </Button>
                  {isEditing && (
                    <Button type="button" variant="outline" onClick={handleCancel}>
                      Batal
                    </Button>
                  )}
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* List Section */}
        <div className="lg:col-span-2">
          {/* SEARCH AND FILTER BAR */}
          <Card className="mb-4">
            <CardContent className="pt-6 pb-4">
              {/* Search Bar - Untuk Semua User */}
              <div className="space-y-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <Input
                    type="text"
                    placeholder="Cari nama, tempat lahir, alamat, telepon, email, atau instansi..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 pr-10"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery("")}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  )}
                </div>

                {/* Filter Controls - Hanya untuk Admin */}
                {isAdmin && (
                  <div className="flex items-center gap-2 flex-wrap">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setShowFilters(!showFilters)}
                      className={`${showFilters ? "bg-blue-50 border-blue-300" : ""}`}
                    >
                      <Filter className="w-4 h-4 mr-2" />
                      Filter {showFilters ? "▲" : "▼"}
                    </Button>

                    {hasActiveFilters && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={clearFilters}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <X className="w-4 h-4 mr-2" />
                        Reset Filter
                      </Button>
                    )}

                    {/* Active Filter Badges */}
                    {hasActiveFilters && (
                      <div className="flex items-center gap-2 flex-wrap">
                        {searchQuery && (
                          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                            Search: "{searchQuery}"
                          </span>
                        )}
                        {(filterUmurMin || filterUmurMax) && (
                          <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded-full">
                            Umur: {filterUmurMin || "0"} - {filterUmurMax || "∞"}
                          </span>
                        )}
                        {filterTahunLahir && (
                          <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
                            Tahun Lahir: {filterTahunLahir}
                          </span>
                        )}
                        {filterStatus && (
                          <span className="text-xs bg-orange-100 text-orange-700 px-2 py-1 rounded-full">
                            Status: {filterStatus}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Filter Panel - Expandable untuk Admin */}
                {isAdmin && showFilters && (
                  <div className="grid md:grid-cols-3 gap-4 pt-3 border-t">
                    {/* Filter Umur */}
                    <div className="space-y-2">
                      <Label className="text-xs font-semibold text-gray-700">Filter Umur</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          placeholder="Min"
                          value={filterUmurMin}
                          onChange={(e) => setFilterUmurMin(e.target.value)}
                          min="0"
                          max="100"
                          className="text-sm"
                        />
                        <span className="text-gray-500">-</span>
                        <Input
                          type="number"
                          placeholder="Max"
                          value={filterUmurMax}
                          onChange={(e) => setFilterUmurMax(e.target.value)}
                          min="0"
                          max="100"
                          className="text-sm"
                        />
                      </div>
                      <p className="text-xs text-gray-500">Contoh: 18 - 25 tahun</p>
                    </div>

                    {/* Filter Tahun Lahir */}
                    <div className="space-y-2">
                      <Label htmlFor="filterTahunLahir" className="text-xs font-semibold text-gray-700">
                        Filter Tahun Lahir
                      </Label>
                      <Input
                        id="filterTahunLahir"
                        type="number"
                        placeholder="Contoh: 2000"
                        value={filterTahunLahir}
                        onChange={(e) => setFilterTahunLahir(e.target.value)}
                        min="1900"
                        max={new Date().getFullYear()}
                        className="text-sm"
                      />
                      <p className="text-xs text-gray-500">Filter berdasarkan tahun lahir</p>
                    </div>

                    {/* Filter Status */}
                    <div className="space-y-2">
                      <Label htmlFor="filterStatus" className="text-xs font-semibold text-gray-700">
                        Filter Status
                      </Label>
                      <select
                        id="filterStatus"
                        value={filterStatus}
                        onChange={(e) => setFilterStatus(e.target.value as "" | "Sekolah" | "Bekerja" | "Tidak Bekerja")}
                        className="h-9 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                      >
                        <option value="">Semua Status</option>
                        <option value="Sekolah">Sekolah</option>
                        <option value="Bekerja">Bekerja</option>
                        <option value="Tidak Bekerja">Tidak Bekerja</option>
                      </select>
                      <p className="text-xs text-gray-500">Filter berdasarkan status pekerjaan</p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                Daftar Atlet ({filteredAtletList.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {filteredAtletList.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>Belum ada data atlet</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredAtletList.map((atlet) => (
                    <div
                      key={atlet.id}
                      className={`border rounded-lg p-4 transition-shadow bg-white ${
                        canAtletEdit(atlet) 
                          ? "border-green-300 bg-green-50/50 hover:shadow-lg" 
                          : "hover:shadow-md"
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h4 className="font-semibold text-lg text-gray-800">
                              {atlet.nama}
                            </h4>
                            {canAtletEdit(atlet) && (
                              <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full font-medium">
                                Biodata Anda
                              </span>
                            )}
                          </div>
                          <div className="space-y-1 text-sm text-gray-600">
                            <p>
                              <span className="font-medium">TTL:</span>{" "}
                              {atlet.tempatLahir}, {formatTanggal(atlet.tanggalLahir)}
                            </p>
                            <p>
                              <span className="font-medium">Umur:</span>{" "}
                              {hitungUmur(atlet.tanggalLahir)} tahun
                            </p>
                            <p>
                              <span className="font-medium">Jenis Kelamin:</span>{" "}
                              {atlet.jenisKelamin}
                            </p>
                            <p>
                              <span className="font-medium">Alamat:</span>{" "}
                              {atlet.alamat}
                            </p>
                            <p>
                              <span className="font-medium">Telepon:</span>{" "}
                              {atlet.telepon}
                            </p>
                            <p>
                              <span className="font-medium">Email:</span>{" "}
                              {atlet.email}
                            </p>
                            <p>
                              <span className="font-medium">Status:</span>{" "}
                              {atlet.statusPekerjaan}
                            </p>
                            {atlet.statusPekerjaan !== "Tidak Bekerja" && atlet.namaInstansi && (
                              <p>
                                <span className="font-medium">
                                  {atlet.statusPekerjaan === "Sekolah" 
                                    ? "Nama Sekolah" 
                                    : "Nama Perusahaan/Instansi"}:
                                </span>{" "}
                                {atlet.namaInstansi}
                              </p>
                            )}
                            {atlet.tanggalDaftar && (
                              <p>
                                <span className="font-medium">Tanggal Daftar:</span>{" "}
                                {formatTanggal(atlet.tanggalDaftar)}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-2 ml-4">
                          {/* Admin bisa edit semua */}
                          {isAdmin && (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleEdit(atlet)}
                                className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                              >
                                <Pencil className="w-4 h-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleDelete(atlet.id)}
                                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </>
                          )}
                          
                          {/* Atlet: Jika toggle aktif, tampilkan tombol edit di semua biodata */}
                          {isAtlet && allowAtletEdit && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleEdit(atlet)}
                              className={
                                canAtletEdit(atlet)
                                  ? "text-green-600 hover:text-green-700 hover:bg-green-50 border-green-300"
                                  : "text-gray-600 hover:text-gray-700 hover:bg-gray-50"
                              }
                            >
                              <Pencil className="w-4 h-4 mr-1" />
                              {canAtletEdit(atlet) ? "Edit Biodata Saya" : "Edit"}
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Modal Form untuk Atlet yang sedang edit */}
      {isAtlet && isEditing && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Pencil className="w-5 h-5" />
                Edit Biodata Saya
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="nama-edit">Nama Lengkap</Label>
                  <Input
                    id="nama-edit"
                    type="text"
                    placeholder="Masukkan nama lengkap"
                    value={formData.nama}
                    onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                    required
                    disabled
                    className="bg-gray-100"
                  />
                  <p className="text-xs text-gray-500">Nama tidak dapat diubah</p>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="tempatLahir-edit">Tempat Lahir</Label>
                    <Input
                      id="tempatLahir-edit"
                      type="text"
                      placeholder="Masukkan tempat lahir"
                      value={formData.tempatLahir}
                      onChange={(e) => setFormData({ ...formData, tempatLahir: e.target.value })}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="tanggalLahir-edit">Tanggal Lahir</Label>
                    <Input
                      id="tanggalLahir-edit"
                      type="date"
                      value={formData.tanggalLahir}
                      onChange={(e) => setFormData({ ...formData, tanggalLahir: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="jenisKelamin-edit">Jenis Kelamin</Label>
                  <select
                    id="jenisKelamin-edit"
                    value={formData.jenisKelamin}
                    onChange={(e) => setFormData({ ...formData, jenisKelamin: e.target.value as "Laki-laki" | "Perempuan" })}
                    className="h-9 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    required
                  >
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="alamat-edit">Alamat</Label>
                  <Textarea
                    id="alamat-edit"
                    placeholder="Masukkan alamat"
                    value={formData.alamat}
                    onChange={(e) => setFormData({ ...formData, alamat: e.target.value })}
                    required
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="telepon-edit">Telepon</Label>
                    <Input
                      id="telepon-edit"
                      type="text"
                      placeholder="Masukkan telepon"
                      value={formData.telepon}
                      onChange={(e) => setFormData({ ...formData, telepon: e.target.value })}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email-edit">Email</Label>
                    <Input
                      id="email-edit"
                      type="email"
                      placeholder="Masukkan email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="statusPekerjaan-edit">Status</Label>
                  <select
                    id="statusPekerjaan-edit"
                    value={formData.statusPekerjaan}
                    onChange={(e) => {
                      const newStatus = e.target.value as "Sekolah" | "Bekerja" | "Tidak Bekerja";
                      setFormData({ 
                        ...formData, 
                        statusPekerjaan: newStatus,
                        // Clear instansi jika "Tidak Bekerja"
                        namaInstansi: newStatus === "Tidak Bekerja" ? "" : formData.namaInstansi
                      });
                    }}
                    className="h-9 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    required
                  >
                    <option value="Sekolah">Sekolah</option>
                    <option value="Bekerja">Bekerja</option>
                    <option value="Tidak Bekerja">Tidak Bekerja</option>
                  </select>
                </div>

                {/* Hanya tampilkan field instansi jika bukan "Tidak Bekerja" */}
                {formData.statusPekerjaan !== "Tidak Bekerja" && (
                  <div className="space-y-2">
                    <Label htmlFor="namaInstansi-edit">
                      {formData.statusPekerjaan === "Sekolah" 
                        ? "Nama Sekolah" 
                        : "Nama Perusahaan/Instansi"}
                    </Label>
                    <Input
                      id="namaInstansi-edit"
                      type="text"
                      placeholder={
                        formData.statusPekerjaan === "Sekolah" 
                          ? "Contoh: SMK Negeri 1 Banjarbaru" 
                          : "Contoh: PT. Indocement Karya Prima"
                      }
                      value={formData.namaInstansi}
                      onChange={(e) => setFormData({ ...formData, namaInstansi: e.target.value })}
                      required
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="tanggalDaftar-edit">Tanggal Daftar</Label>
                  <Input
                    id="tanggalDaftar-edit"
                    type="date"
                    value={formData.tanggalDaftar}
                    onChange={(e) => setFormData({ ...formData, tanggalDaftar: e.target.value })}
                    required
                    disabled
                    className="bg-gray-100"
                  />
                  <p className="text-xs text-gray-500">Tanggal daftar tidak dapat diubah</p>
                </div>

                <div className="flex gap-2 pt-4 border-t">
                  <Button type="submit" className="flex-1 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800">
                    Simpan Perubahan
                  </Button>
                  <Button type="button" variant="outline" onClick={handleCancel} className="flex-1">
                    Batal
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}