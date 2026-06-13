import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Trophy, Target, TrendingUp, Trash2 } from "lucide-react";
import { useSkor } from "../context/SkorContext";
import { Button } from "./ui/button";
import { useAuth } from "../context/AuthContext";

export function MonitoringAirPistol() {
  const { skorList, deleteSkor } = useSkor();
  const { role } = useAuth();
  const isAdmin = role === "admin";
  
  // Filter hanya Air Pistol - backward compatible dengan format lama dan baru
  const airPistolList = skorList.filter((skor) => 
    skor.kategori === "10M Air Pistol" || skor.kategori === "Air Pistol 10M"
  );

  const getPersentase = (skor: number, maksimal: number) => {
    return ((skor / maksimal) * 100).toFixed(1);
  };

  const atletPerformance = airPistolList.reduce((acc, skor) => {
    if (!acc[skor.namaAtlet]) {
      acc[skor.namaAtlet] = { maxSkor: 0 };
    }
    // Simpan skor tertinggi
    if (skor.total > acc[skor.namaAtlet].maxSkor) {
      acc[skor.namaAtlet].maxSkor = skor.total;
    }
    return acc;
  }, {} as { [key: string]: { maxSkor: number } });

  const avgPerformance = Object.entries(atletPerformance).map(([nama, data]) => ({
    nama,
    rata: data.maxSkor,
  })).sort((a, b) => b.rata - a.rata);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold text-gray-800 mb-2">Monitoring Air Pistol 10M</h2>
        <p className="text-gray-600">Pantau performa dan riwayat skor latihan Air Pistol 10M</p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="bg-blue-100 p-3 rounded-full">
                <Target className="w-6 h-6 text-blue-700" />
              </div>
              <div>
                <p className="text-gray-500 text-sm">Total Skor</p>
                <p className="text-2xl font-bold text-gray-800">{airPistolList.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="bg-green-100 p-3 rounded-full">
                <TrendingUp className="w-6 h-6 text-green-700" />
              </div>
              <div>
                <p className="text-gray-500 text-sm">Rata-rata Akurasi</p>
                <p className="text-2xl font-bold text-gray-800">
                  {airPistolList.length > 0
                    ? (airPistolList.reduce((acc, s) => acc + (s.total / 600) * 100, 0) / airPistolList.length).toFixed(1)
                    : "0"}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="bg-yellow-100 p-3 rounded-full">
                <Trophy className="w-6 h-6 text-yellow-700" />
              </div>
              <div>
                <p className="text-gray-500 text-sm">Skor Tertinggi</p>
                <p className="text-2xl font-bold text-gray-800">
                  {airPistolList.length > 0
                    ? Math.max(...airPistolList.map(s => s.total))
                    : "0"}/600
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Performance Ranking */}
        {avgPerformance.length > 0 && (
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="w-5 h-5" />
                  Performa Atlet
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {avgPerformance.map((atlet, index) => (
                    <div key={atlet.nama} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-500">#{index + 1}</span>
                        <span className="text-sm">{atlet.nama}</span>
                      </div>
                      <span className="font-semibold text-blue-700">{atlet.rata}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* List Section */}
        <div className={avgPerformance.length > 0 ? "lg:col-span-2" : "lg:col-span-3"}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="w-5 h-5" />
                Riwayat Skor ({airPistolList.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {airPistolList.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <Target className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>Belum ada data skor Air Pistol 10M</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {airPistolList.slice().reverse().map((skor) => (
                    <div
                      key={skor.id}
                      className="border rounded-lg p-4 hover:shadow-md transition-shadow bg-white"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h4 className="font-semibold text-lg text-gray-800">
                            {skor.namaAtlet}
                          </h4>
                          <p className="text-sm text-gray-500">{skor.tanggal}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="px-3 py-1 rounded-full text-xs font-medium border bg-blue-100 text-blue-700 border-blue-300">
                            Air Pistol 10M
                          </span>
                          {isAdmin && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => deleteSkor(skor.id)}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                      
                      {/* Detail Seri */}
                      <div className="grid grid-cols-6 gap-2 mb-3">
                        <div className="text-center p-2 bg-blue-50 rounded">
                          <p className="text-xs text-gray-500">Seri 1</p>
                          <p className="font-semibold text-sm">{skor.seri1}</p>
                        </div>
                        <div className="text-center p-2 bg-blue-50 rounded">
                          <p className="text-xs text-gray-500">Seri 2</p>
                          <p className="font-semibold text-sm">{skor.seri2}</p>
                        </div>
                        <div className="text-center p-2 bg-blue-50 rounded">
                          <p className="text-xs text-gray-500">Seri 3</p>
                          <p className="font-semibold text-sm">{skor.seri3}</p>
                        </div>
                        <div className="text-center p-2 bg-blue-50 rounded">
                          <p className="text-xs text-gray-500">Seri 4</p>
                          <p className="font-semibold text-sm">{skor.seri4}</p>
                        </div>
                        <div className="text-center p-2 bg-blue-50 rounded">
                          <p className="text-xs text-gray-500">Seri 5</p>
                          <p className="font-semibold text-sm">{skor.seri5}</p>
                        </div>
                        <div className="text-center p-2 bg-blue-50 rounded">
                          <p className="text-xs text-gray-500">Seri 6</p>
                          <p className="font-semibold text-sm">{skor.seri6}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="flex-1">
                          <div className="flex justify-between text-sm mb-1">
                            <span className="text-gray-600">Total Skor: {skor.total}/600</span>
                            <span className="font-semibold text-gray-800">
                              {getPersentase(skor.total, 600)}%
                            </span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div
                              className="bg-blue-600 h-2 rounded-full transition-all"
                              style={{ width: `${getPersentase(skor.total, 600)}%` }}
                            />
                          </div>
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
    </div>
  );
}