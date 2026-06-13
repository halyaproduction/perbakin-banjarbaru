import { useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Award, Plus, Trash2, MapPin, Calendar, Users, UserCheck, Search, ChevronDown, X } from "lucide-react";
import { useKejuaraan } from "../context/KejuaraanContext";
import { useAtlet } from "../context/AtletContext";
import { useAuth } from "../context/AuthContext";

export function Kejuaraan() {
  const { kejuaraanList, addKejuaraan, deleteKejuaraan } = useKejuaraan();
  const { atletList } = useAtlet();
  const { role } = useAuth();
  const isAdmin = role === "admin";

  const [searchAtlet, setSearchAtlet] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [formData, setFormData] = useState({
    namaKejuaraan: "",
    atletYangMengikuti: [] as string[],
    tanggalMulai: "",
    tanggalSelesai: "",
    lokasi: "",
    tingkat: "Lokal" as "Lokal" | "Provinsi" | "Nasional" | "Internasional",
    penyelenggara: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (
      !formData.namaKejuaraan ||
      !formData.tanggalMulai ||
      !formData.tanggalSelesai ||
      !formData.lokasi ||
      !formData.penyelenggara
    ) {
      alert("Mohon lengkapi semua field yang diperlukan!");
      return;
    }

    if (new Date(formData.tanggalSelesai) < new Date(formData.tanggalMulai)) {
      alert("Tanggal selesai tidak boleh lebih awal dari tanggal mulai!");
      return;
    }

    addKejuaraan({
      ...formData,
      jumlahPeserta: formData.atletYangMengikuti.length,
    });
    
    // Reset form
    setFormData({
      namaKejuaraan: "",
      atletYangMengikuti: [],
      tanggalMulai: "",
      tanggalSelesai: "",
      lokasi: "",
      tingkat: "Lokal",
      penyelenggara: "",
    });
    
    alert("Kejuaraan berhasil ditambahkan!");
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleAtletToggle = (namaAtlet: string) => {
    setFormData((prev) => {
      const isSelected = prev.atletYangMengikuti.includes(namaAtlet);
      return {
        ...prev,
        atletYangMengikuti: isSelected
          ? prev.atletYangMengikuti.filter((nama) => nama !== namaAtlet)
          : [...prev.atletYangMengikuti, namaAtlet],
      };
    });
  };

  const getTingkatBadge = (tingkat: string) => {
    const colors = {
      Lokal: "bg-gray-100 text-gray-800 border-gray-300",
      Provinsi: "bg-red-100 text-red-800 border-red-300",
      Nasional: "bg-red-200 text-red-900 border-red-400",
      Internasional: "bg-gray-800 text-white border-gray-900",
    };
    return colors[tingkat as keyof typeof colors] || "bg-gray-100 text-gray-800 border-gray-300";
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="bg-blue-100 p-3 rounded-full">
          <Award className="w-8 h-8 text-blue-700" />
        </div>
        <div>
          <h2 className="text-3xl font-bold text-gray-800">Data Kejuaraan</h2>
          <p className="text-gray-600">Kelola data kejuaraan dan kompetisi menembak</p>
        </div>
      </div>

      {/* Form Input */}
      {isAdmin && (
        <Card className="shadow-lg border-blue-200">
          <CardHeader className="bg-gradient-to-r from-blue-50 to-blue-100 border-b border-blue-200">
            <CardTitle className="flex items-center gap-2 text-blue-900">
              <Plus className="w-5 h-5" />
              Tambah Kejuaraan Baru
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                {/* Nama Kejuaraan */}
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="namaKejuaraan" className="text-gray-700 font-semibold">
                    Nama Kejuaraan <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="namaKejuaraan"
                    name="namaKejuaraan"
                    value={formData.namaKejuaraan}
                    onChange={handleInputChange}
                    placeholder="Contoh: Kejuaraan Menembak Nasional 2025"
                    className="focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                </div>

                {/* Tanggal Mulai */}
                <div className="space-y-2">
                  <Label htmlFor="tanggalMulai" className="text-gray-700 font-semibold">
                    Tanggal Mulai <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="tanggalMulai"
                    name="tanggalMulai"
                    type="date"
                    value={formData.tanggalMulai}
                    onChange={handleInputChange}
                    className="focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                </div>

                {/* Tanggal Selesai */}
                <div className="space-y-2">
                  <Label htmlFor="tanggalSelesai" className="text-gray-700 font-semibold">
                    Tanggal Selesai <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="tanggalSelesai"
                    name="tanggalSelesai"
                    type="date"
                    value={formData.tanggalSelesai}
                    onChange={handleInputChange}
                    className="focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                </div>

                {/* Lokasi */}
                <div className="space-y-2">
                  <Label htmlFor="lokasi" className="text-gray-700 font-semibold">
                    Lokasi <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="lokasi"
                    name="lokasi"
                    value={formData.lokasi}
                    onChange={handleInputChange}
                    placeholder="Contoh: Jakarta Convention Center"
                    className="focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                </div>

                {/* Tingkat */}
                <div className="space-y-2">
                  <Label htmlFor="tingkat" className="text-gray-700 font-semibold">
                    Tingkat Kejuaraan <span className="text-red-500">*</span>
                  </Label>
                  <select
                    id="tingkat"
                    name="tingkat"
                    value={formData.tingkat}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="Lokal">Lokal</option>
                    <option value="Provinsi">Provinsi</option>
                    <option value="Nasional">Nasional</option>
                    <option value="Internasional">Internasional</option>
                  </select>
                </div>

                {/* Atlet Yang Mengikuti */}
                <div className="space-y-3 md:col-span-2">
                  <Label className="text-gray-700 font-semibold">
                    Atlet Yang Mengikuti
                    {formData.atletYangMengikuti.length > 0 && (
                      <span className="ml-2 text-sm text-blue-600">
                        ({formData.atletYangMengikuti.length} atlet dipilih)
                      </span>
                    )}
                  </Label>
                  {atletList.length === 0 ? (
                    <div className="text-sm text-gray-500 p-3 bg-gray-50 rounded-lg border border-gray-200">
                      Belum ada atlet terdaftar. Tambahkan atlet terlebih dahulu di menu Data Atlet.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {/* Dropdown Trigger */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                          className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg text-left flex items-center justify-between hover:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                        >
                          <span className="text-gray-700">
                            {formData.atletYangMengikuti.length === 0
                              ? "Pilih atlet yang mengikuti kejuaraan..."
                              : `${formData.atletYangMengikuti.length} atlet dipilih`}
                          </span>
                          <ChevronDown
                            className={`w-5 h-5 text-gray-400 transition-transform ${
                              isDropdownOpen ? "rotate-180" : ""
                            }`}
                          />
                        </button>

                        {/* Dropdown Panel */}
                        {isDropdownOpen && (
                          <div className="absolute z-10 w-full mt-2 bg-white border border-gray-300 rounded-lg shadow-lg max-h-80 overflow-hidden">
                            {/* Search Box in Dropdown */}
                            <div className="p-3 border-b border-gray-200 bg-gray-50">
                              <div className="relative">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                                <Input
                                  type="text"
                                  placeholder="Cari nama atlet..."
                                  value={searchAtlet}
                                  onChange={(e) => setSearchAtlet(e.target.value)}
                                  className="pl-10"
                                  onClick={(e) => e.stopPropagation()}
                                />
                              </div>
                            </div>

                            {/* Atlet List with Checkboxes */}
                            <div className="max-h-60 overflow-y-auto">
                              {atletList
                                .filter((atlet) =>
                                  atlet.nama.toLowerCase().includes(searchAtlet.toLowerCase())
                                )
                                .map((atlet) => (
                                  <label
                                    key={atlet.id}
                                    className="flex items-center gap-3 px-4 py-3 hover:bg-blue-50 cursor-pointer transition-colors border-b border-gray-100 last:border-b-0"
                                  >
                                    <input
                                      type="checkbox"
                                      checked={formData.atletYangMengikuti.includes(atlet.nama)}
                                      onChange={() => handleAtletToggle(atlet.nama)}
                                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                    />
                                    <span className="text-sm text-gray-700 flex-1">{atlet.nama}</span>
                                  </label>
                                ))}

                              {/* No Results */}
                              {searchAtlet &&
                                atletList.filter((atlet) =>
                                  atlet.nama.toLowerCase().includes(searchAtlet.toLowerCase())
                                ).length === 0 && (
                                  <div className="text-center py-8 text-gray-500 text-sm">
                                    <Search className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                                    <p>Tidak ada atlet yang ditemukan</p>
                                  </div>
                                )}
                            </div>

                            {/* Footer with Select All / Clear All */}
                            <div className="p-3 border-t border-gray-200 bg-gray-50 flex gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  const filteredAtlet = atletList
                                    .filter((atlet) =>
                                      atlet.nama.toLowerCase().includes(searchAtlet.toLowerCase())
                                    )
                                    .map((a) => a.nama);
                                  setFormData((prev) => ({
                                    ...prev,
                                    atletYangMengikuti: Array.from(new Set([...prev.atletYangMengikuti, ...filteredAtlet])),
                                  }));
                                }}
                                className="flex-1 px-3 py-2 text-xs font-medium text-blue-600 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 transition-colors"
                              >
                                Pilih Semua
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setFormData((prev) => ({
                                    ...prev,
                                    atletYangMengikuti: [],
                                  }));
                                }}
                                className="flex-1 px-3 py-2 text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded hover:bg-red-100 transition-colors"
                              >
                                Hapus Semua
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Selected Athletes Display */}
                      {formData.atletYangMengikuti.length > 0 && (
                        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                          <div className="flex items-center gap-2 mb-2">
                            <UserCheck className="w-4 h-4 text-blue-600" />
                            <span className="text-sm font-semibold text-blue-900">
                              Atlet Terpilih:
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {formData.atletYangMengikuti.map((namaAtlet, index) => (
                              <span
                                key={index}
                                className="inline-flex items-center gap-1 px-3 py-1 bg-blue-600 text-white rounded-full text-xs font-medium"
                              >
                                {namaAtlet}
                                <button
                                  type="button"
                                  onClick={() => handleAtletToggle(namaAtlet)}
                                  className="ml-1 hover:bg-blue-700 rounded-full p-0.5 transition-colors"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Penyelenggara */}
                <div className="space-y-2">
                  <Label htmlFor="penyelenggara" className="text-gray-700 font-semibold">
                    Penyelenggara <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="penyelenggara"
                    name="penyelenggara"
                    value={formData.penyelenggara}
                    onChange={handleInputChange}
                    placeholder="Contoh: PERBAKIN Indonesia"
                    className="focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                Tambah Kejuaraan
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Daftar Kejuaraan */}
      <Card className="shadow-lg">
        <CardHeader className="bg-gradient-to-r from-blue-50 to-blue-100 border-b border-blue-200">
          <CardTitle className="text-blue-900">
            Daftar Kejuaraan ({kejuaraanList.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {kejuaraanList.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Award className="w-16 h-16 mx-auto mb-4 text-gray-300" />
              <p className="text-lg">Belum ada data kejuaraan</p>
              <p className="text-sm">Tambahkan kejuaraan menggunakan form di atas</p>
            </div>
          ) : (
            <div className="space-y-4">
              {kejuaraanList.map((kejuaraan) => (
                <div
                  key={kejuaraan.id}
                  className="border border-gray-200 rounded-lg p-5 hover:shadow-md transition-shadow bg-white"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 space-y-3">
                      <div className="flex items-center gap-3 flex-wrap">
                        <h3 className="text-xl font-bold text-gray-800">
                          {kejuaraan.namaKejuaraan}
                        </h3>
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${getTingkatBadge(kejuaraan.tingkat)}`}>
                          {kejuaraan.tingkat}
                        </span>
                      </div>
                      
                      <div className="grid md:grid-cols-2 gap-3 text-sm text-gray-600">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-blue-600" />
                          <span>
                            <span className="font-semibold">Tanggal:</span>{" "}
                            {new Date(kejuaraan.tanggalMulai).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}{" "}
                            -{" "}
                            {new Date(kejuaraan.tanggalSelesai).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-blue-600" />
                          <span>
                            <span className="font-semibold">Lokasi:</span> {kejuaraan.lokasi}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-blue-600" />
                          <span>
                            <span className="font-semibold">Peserta:</span> {kejuaraan.jumlahPeserta} orang
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Award className="w-4 h-4 text-blue-600" />
                          <span>
                            <span className="font-semibold">Penyelenggara:</span> {kejuaraan.penyelenggara}
                          </span>
                        </div>
                      </div>

                      {/* Daftar Atlet Yang Mengikuti */}
                      {kejuaraan.atletYangMengikuti && kejuaraan.atletYangMengikuti.length > 0 && (
                        <div className="space-y-2 pt-2 border-t border-gray-200">
                          <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                            <UserCheck className="w-4 h-4 text-blue-600" />
                            <span>Atlet Yang Mengikuti:</span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {kejuaraan.atletYangMengikuti.map((namaAtlet, index) => (
                              <span
                                key={index}
                                className="px-3 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded-full text-xs font-medium"
                              >
                                {namaAtlet}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                    
                    {isAdmin && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          if (confirm("Apakah Anda yakin ingin menghapus kejuaraan ini?")) {
                            deleteKejuaraan(kejuaraan.id);
                          }
                        }}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}