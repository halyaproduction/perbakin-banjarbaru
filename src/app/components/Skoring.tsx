import { useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Plus, Target, Info } from "lucide-react";
import { useAtlet } from "../context/AtletContext";
import { useSkor } from "../context/SkorContext";
import { useAuth } from "../context/AuthContext";
import { Navigate } from "react-router";

export function Skoring() {
  const { atletList } = useAtlet();
  const { addSkor } = useSkor();
  const { role } = useAuth();

  // Redirect non-admin users
  if (role !== "admin") {
    return <Navigate to="/" replace />;
  }

  const [formData, setFormData] = useState({
    namaAtlet: "",
    kategori: "",
    tanggal: "",
    seri1: "",
    seri2: "",
    seri3: "",
    seri4: "",
    seri5: "",
    seri6: "",
  });

  const hitungTotal = () => {
    if (!formData.kategori) return 0;

    if (formData.kategori === "10M Air Rifle") {
      const parseValue = (val: string) => {
        if (!val || val === "") return 0;
        const normalized = val.toString().replace(',', '.');
        const parsed = parseFloat(normalized);
        return isNaN(parsed) ? 0 : parsed;
      };

      const total = 
        parseValue(formData.seri1) +
        parseValue(formData.seri2) +
        parseValue(formData.seri3) +
        parseValue(formData.seri4) +
        parseValue(formData.seri5) +
        parseValue(formData.seri6);
      
      return Math.round(total * 10) / 10;
    } else {
      const parseIntValue = (val: string) => {
        if (!val || val === "") return 0;
        const parsed = Number(val);
        return isNaN(parsed) ? 0 : parsed;
      };
      
      const total = 
        parseIntValue(formData.seri1) +
        parseIntValue(formData.seri2) +
        parseIntValue(formData.seri3) +
        parseIntValue(formData.seri4) +
        parseIntValue(formData.seri5) +
        parseIntValue(formData.seri6);
      
      return total;
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const parseAndStore = (val: string) => {
      if (formData.kategori === "10M Air Rifle") {
        const normalized = val.toString().replace(',', '.');
        const parsed = parseFloat(normalized);
        return isNaN(parsed) ? 0 : parsed;
      } else {
        const parsed = Number(val);
        return isNaN(parsed) ? 0 : parsed;
      }
    };

    const newSkor = {
      id: Date.now().toString(),
      namaAtlet: formData.namaAtlet,
      kategori: formData.kategori as "10M Air Pistol" | "10M Air Rifle" | "OutDoor",
      tanggal: formData.tanggal,
      seri1: parseAndStore(formData.seri1),
      seri2: parseAndStore(formData.seri2),
      seri3: parseAndStore(formData.seri3),
      seri4: parseAndStore(formData.seri4),
      seri5: parseAndStore(formData.seri5),
      seri6: parseAndStore(formData.seri6),
      total: hitungTotal(),
      skor: hitungTotal(), // Untuk backward compatibility dengan RekapanMonitoring
    };

    addSkor(newSkor);

    // Reset form
    setFormData({
      namaAtlet: "",
      kategori: "",
      tanggal: "",
      seri1: "",
      seri2: "",
      seri3: "",
      seri4: "",
      seri5: "",
      seri6: "",
    });

    alert("Skor berhasil disimpan!");
  };

  const isAirRifle = formData.kategori === "10M Air Rifle";
  const isAirPistol = formData.kategori === "10M Air Pistol";

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold text-gray-800 mb-2">Input Skor Latihan</h2>
        <p className="text-gray-600">Masukkan data skor latihan atlet untuk Air Pistol 10M dan Air Rifle 10M</p>
      </div>

      <div className="max-w-2xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="w-5 h-5" />
              Form Input Skor
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Nama Atlet */}
              <div className="space-y-2">
                <Label htmlFor="namaAtlet">Nama Atlet</Label>
                <select
                  id="namaAtlet"
                  value={formData.namaAtlet}
                  onChange={(e) => setFormData({ ...formData, namaAtlet: e.target.value })}
                  className="h-9 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                  required
                >
                  <option value="">Pilih nama atlet</option>
                  {atletList.map((atlet) => (
                    <option key={atlet.id} value={atlet.nama}>
                      {atlet.nama}
                    </option>
                  ))}
                </select>
              </div>

              {/* Kategori */}
              <div className="space-y-2">
                <Label htmlFor="kategori">Kategori</Label>
                <select
                  id="kategori"
                  value={formData.kategori}
                  onChange={(e) => setFormData({ ...formData, kategori: e.target.value })}
                  className="h-9 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                  required
                >
                  <option value="">Pilih kategori</option>
                  <option value="10M Air Pistol">10M Air Pistol</option>
                  <option value="10M Air Rifle">10M Air Rifle</option>
                  <option value="OutDoor">OutDoor</option>
                </select>
              </div>

              {/* Info Box */}
              {formData.kategori && (
                <div className={`flex items-start gap-3 p-4 rounded-lg border ${
                  isAirRifle 
                    ? "bg-orange-50 border-orange-200" 
                    : "bg-purple-50 border-purple-200"
                }`}>
                  <Info className={`w-5 h-5 mt-0.5 flex-shrink-0 ${
                    isAirRifle ? "text-orange-600" : "text-purple-600"
                  }`} />
                  <div>
                    <p className={`font-semibold text-sm ${
                      isAirRifle ? "text-orange-800" : "text-purple-800"
                    }`}>
                      {isAirRifle ? "10M Air Rifle" : "10M Air Pistol"}
                    </p>
                    <p className={`text-xs mt-1 ${
                      isAirRifle ? "text-orange-700" : "text-purple-700"
                    }`}>
                      {isAirRifle 
                        ? "Maksimal skor per seri: 109 (mendukung desimal, contoh: 105.5)"
                        : "Maksimal skor per seri: 100 (bilangan bulat)"
                      }
                    </p>
                    <p className={`text-xs mt-1 ${
                      isAirRifle ? "text-orange-700" : "text-purple-700"
                    }`}>
                      {isAirRifle 
                        ? "Total maksimal: 654 (6 seri × 109)"
                        : "Total maksimal: 600 (6 seri × 100)"
                      }
                    </p>
                  </div>
                </div>
              )}

              {/* Tanggal */}
              <div className="space-y-2">
                <Label htmlFor="tanggal">Tanggal</Label>
                <Input
                  id="tanggal"
                  type="date"
                  value={formData.tanggal}
                  onChange={(e) => setFormData({ ...formData, tanggal: e.target.value })}
                  required
                />
              </div>

              {/* Seri 1-6 */}
              <div className="grid grid-cols-2 gap-4">
                {[1, 2, 3, 4, 5, 6].map((num) => {
                  const key = `seri${num}` as keyof typeof formData;
                  return (
                    <div key={num} className="space-y-2">
                      <Label htmlFor={key}>
                        Seri {num}
                        {isAirRifle && <span className="text-xs text-gray-500 ml-2">(Max: 109)</span>}
                        {isAirPistol && <span className="text-xs text-gray-500 ml-2">(Max: 100)</span>}
                      </Label>
                      <Input
                        id={key}
                        type={isAirRifle ? "text" : "number"}
                        placeholder={isAirRifle ? "105.5" : isAirPistol ? "0-100" : "Pilih kategori"}
                        min={isAirPistol ? "0" : undefined}
                        max={isAirPistol ? "100" : undefined}
                        step={isAirPistol ? "1" : undefined}
                        value={formData[key]}
                        onChange={(e) => {
                          const value = e.target.value;
                          
                          // Validasi untuk Air Rifle: maksimal 109 dengan desimal
                          if (isAirRifle && value) {
                            const normalized = value.replace(',', '.');
                            const numValue = parseFloat(normalized);
                            if (!isNaN(numValue) && numValue > 109) {
                              return; // Jangan update jika lebih dari 109
                            }
                            // Allow only numbers and one decimal point
                            if (!/^\d*\.?\d*$/.test(normalized)) {
                              return;
                            }
                          }
                          
                          // Validasi untuk Air Pistol: maksimal 100
                          if (isAirPistol && value) {
                            const numValue = parseInt(value);
                            if (!isNaN(numValue) && numValue > 100) {
                              return; // Jangan update jika lebih dari 100
                            }
                          }
                          
                          setFormData({ ...formData, [key]: value });
                        }}
                        disabled={!formData.kategori}
                        required
                      />
                    </div>
                  );
                })}
              </div>

              {/* Total */}
              <div className="space-y-2">
                <Label htmlFor="total">Total Skor</Label>
                <Input
                  id="total"
                  type="text"
                  value={hitungTotal()}
                  readOnly
                  className="bg-gray-100 font-semibold"
                />
              </div>

              <Button type="submit" className="w-full bg-gradient-to-r from-red-700 to-gray-900 hover:from-red-800 hover:to-black">
                <Target className="w-4 h-4 mr-2" />
                Simpan Skor
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}