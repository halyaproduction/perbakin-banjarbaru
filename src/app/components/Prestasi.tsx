import { useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Trophy, Plus, Trash2 } from "lucide-react";
import { useAtlet } from "../context/AtletContext";
import { usePrestasi } from "../context/PrestasiContext";
import { useKejuaraan } from "../context/KejuaraanContext";
import { useAuth } from "../context/AuthContext";

export function Prestasi() {
  const { atletList } = useAtlet();
  const { prestasiList, addPrestasi, deletePrestasi } = usePrestasi();
  const { kejuaraanList } = useKejuaraan();
  const { role } = useAuth();
  const isAdmin = role === "admin";

  const [formData, setFormData] = useState({
    namaAtlet: "",
    namaKejuaraan: "",
    tanggal: "",
    kategori: "10M Air Pistol" as "10M Air Pistol" | "10M Air Rifle" | "OutDoor",
    peringkat: "",
    tingkat: "Lokal" as "Lokal" | "Provinsi" | "Nasional" | "Internasional",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.namaAtlet || !formData.namaKejuaraan || !formData.tanggal || !formData.peringkat) {
      alert("Mohon lengkapi semua field yang diperlukan!");
      return;
    }

    addPrestasi(formData);
    
    // Reset form
    setFormData({
      namaAtlet: "",
      namaKejuaraan: "",
      tanggal: "",
      kategori: "10M Air Pistol",
      peringkat: "",
      tingkat: "Lokal",
    });
    
    alert("Prestasi berhasil ditambahkan!");
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
      // Reset nama atlet jika kejuaraan berubah
      ...(name === "namaKejuaraan" && { namaAtlet: "" }),
    }));
  };

  // Filter atlet berdasarkan kejuaraan yang dipilih
  const getAtletByKejuaraan = () => {
    if (!formData.namaKejuaraan) {
      return [];
    }
    
    const selectedKejuaraan = kejuaraanList.find(
      (k) => k.namaKejuaraan === formData.namaKejuaraan
    );
    
    if (!selectedKejuaraan || selectedKejuaraan.atletYangMengikuti.length === 0) {
      return [];
    }
    
    // Return atlet yang ada di kejuaraan
    return atletList.filter((atlet) =>
      selectedKejuaraan.atletYangMengikuti.includes(atlet.nama)
    );
  };

  const getMedalBadge = (peringkat: string) => {
    const lower = peringkat.toLowerCase();
    if (lower.includes("emas") || lower.includes("1") || lower.includes("juara 1")) {
      return "bg-yellow-100 text-yellow-800 border-yellow-300";
    } else if (lower.includes("perak") || lower.includes("2") || lower.includes("juara 2")) {
      return "bg-gray-100 text-gray-800 border-gray-300";
    } else if (lower.includes("perunggu") || lower.includes("3") || lower.includes("juara 3")) {
      return "bg-orange-100 text-orange-800 border-orange-300";
    }
    return "bg-blue-100 text-blue-800 border-blue-300";
  };

  const getTingkatBadge = (tingkat: string) => {
    const colors = {
      Lokal: "bg-gray-100 text-gray-800",
      Provinsi: "bg-red-100 text-red-800",
      Nasional: "bg-red-200 text-red-900",
      Internasional: "bg-gray-800 text-white",
    };
    return colors[tingkat as keyof typeof colors] || "bg-gray-100 text-gray-800";
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="bg-yellow-100 p-3 rounded-full">
          <Trophy className="w-8 h-8 text-yellow-700" />
        </div>
        <div>
          <h2 className="text-3xl font-bold text-gray-800">Data Prestasi</h2>
          <p className="text-gray-600">Kelola data prestasi atlet PERBAKIN Banjarbaru</p>
        </div>
      </div>

      {/* Form Input */}
      {isAdmin && (
        <Card className="shadow-lg border-yellow-200">
          <CardHeader className="bg-gradient-to-r from-yellow-50 to-yellow-100 border-b border-yellow-200">
            <CardTitle className="flex items-center gap-2 text-yellow-900">
              <Plus className="w-5 h-5" />
              Tambah Prestasi Baru
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                {/* Nama Kejuaraan - Dipindah ke atas */}
                <div className="space-y-2">
                  <Label htmlFor="namaKejuaraan" className="text-gray-700 font-semibold">
                    Nama Kejuaraan <span className="text-red-500">*</span>
                  </Label>
                  <select
                    id="namaKejuaraan"
                    name="namaKejuaraan"
                    value={formData.namaKejuaraan}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500"
                    required
                  >
                    <option value="">-- Pilih Kejuaraan --</option>
                    {kejuaraanList.map((kejuaraan) => (
                      <option key={kejuaraan.id} value={kejuaraan.namaKejuaraan}>
                        {kejuaraan.namaKejuaraan}
                      </option>
                    ))}
                  </select>
                  {kejuaraanList.length === 0 && (
                    <p className="text-xs text-gray-500 mt-1">
                      Belum ada kejuaraan terdaftar. Tambahkan kejuaraan di menu Kejuaraan.
                    </p>
                  )}
                </div>

                {/* Nama Atlet */}
                <div className="space-y-2">
                  <Label htmlFor="namaAtlet" className="text-gray-700 font-semibold">
                    Nama Atlet <span className="text-red-500">*</span>
                  </Label>
                  <select
                    id="namaAtlet"
                    name="namaAtlet"
                    value={formData.namaAtlet}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500"
                    required
                    disabled={!formData.namaKejuaraan}
                  >
                    <option value="">
                      {!formData.namaKejuaraan
                        ? "-- Pilih Kejuaraan Terlebih Dahulu --"
                        : "-- Pilih Atlet --"}
                    </option>
                    {getAtletByKejuaraan().map((atlet) => (
                      <option key={atlet.id} value={atlet.nama}>
                        {atlet.nama}
                      </option>
                    ))}
                  </select>
                  {formData.namaKejuaraan && getAtletByKejuaraan().length === 0 && (
                    <p className="text-xs text-orange-600 mt-1">
                      Tidak ada atlet yang terdaftar di kejuaraan ini.
                    </p>
                  )}
                  {!formData.namaKejuaraan && (
                    <p className="text-xs text-gray-500 mt-1">
                      Pilih kejuaraan untuk melihat daftar atlet peserta.
                    </p>
                  )}
                </div>

                {/* Tanggal */}
                <div className="space-y-2">
                  <Label htmlFor="tanggal" className="text-gray-700 font-semibold">
                    Tanggal <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="tanggal"
                    name="tanggal"
                    type="date"
                    value={formData.tanggal}
                    onChange={handleInputChange}
                    className="focus:ring-yellow-500 focus:border-yellow-500"
                    required
                  />
                </div>

                {/* Kategori */}
                <div className="space-y-2">
                  <Label htmlFor="kategori" className="text-gray-700 font-semibold">
                    Kategori <span className="text-red-500">*</span>
                  </Label>
                  <select
                    id="kategori"
                    name="kategori"
                    value={formData.kategori}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500"
                    required
                  >
                    <option value="10M Air Pistol">10M Air Pistol</option>
                    <option value="10M Air Rifle">10M Air Rifle</option>
                    <option value="OutDoor">OutDoor</option>
                  </select>
                </div>

                {/* Peringkat */}
                <div className="space-y-2">
                  <Label htmlFor="peringkat" className="text-gray-700 font-semibold">
                    Peringkat/Medali <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="peringkat"
                    name="peringkat"
                    value={formData.peringkat}
                    onChange={handleInputChange}
                    placeholder="Contoh: Juara 1, Medali Emas"
                    className="focus:ring-yellow-500 focus:border-yellow-500"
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
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500"
                    required
                  >
                    <option value="Lokal">Lokal</option>
                    <option value="Provinsi">Provinsi</option>
                    <option value="Nasional">Nasional</option>
                    <option value="Internasional">Internasional</option>
                  </select>
                </div>
              </div>

              <Button
                type="submit"
                className="w-full bg-yellow-600 hover:bg-yellow-700 text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                Tambah Prestasi
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Daftar Prestasi */}
      <Card className="shadow-lg">
        <CardHeader className="bg-gradient-to-r from-yellow-50 to-yellow-100 border-b border-yellow-200">
          <CardTitle className="text-yellow-900">
            Daftar Prestasi ({prestasiList.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {prestasiList.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Trophy className="w-16 h-16 mx-auto mb-4 text-gray-300" />
              <p className="text-lg">Belum ada data prestasi</p>
              <p className="text-sm">Tambahkan prestasi atlet menggunakan form di atas</p>
            </div>
          ) : (
            <div className="space-y-4">
              {prestasiList.map((prestasi) => (
                <div
                  key={prestasi.id}
                  className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow bg-white"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-3 flex-wrap">
                        <h3 className="text-lg font-bold text-gray-800">
                          {prestasi.namaAtlet}
                        </h3>
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${getMedalBadge(prestasi.peringkat)}`}>
                          {prestasi.peringkat}
                        </span>
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getTingkatBadge(prestasi.tingkat)}`}>
                          {prestasi.tingkat}
                        </span>
                      </div>
                      
                      <div className="grid md:grid-cols-2 gap-2 text-sm text-gray-600">
                        <div>
                          <span className="font-semibold">Kejuaraan:</span> {prestasi.namaKejuaraan}
                        </div>
                        <div>
                          <span className="font-semibold">Kategori:</span> {prestasi.kategori}
                        </div>
                        <div>
                          <span className="font-semibold">Tanggal:</span>{" "}
                          {new Date(prestasi.tanggal).toLocaleDateString("id-ID", {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          })}
                        </div>
                      </div>
                    </div>
                    
                    {isAdmin && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          if (confirm("Apakah Anda yakin ingin menghapus prestasi ini?")) {
                            deletePrestasi(prestasi.id);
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