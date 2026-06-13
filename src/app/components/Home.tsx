import { Target, Users, Trophy, Award } from "lucide-react";
import { ImageWithFallback } from "./figma/ImageWithFallback";
import { useAtlet } from "../context/AtletContext";
import { usePrestasi } from "../context/PrestasiContext";
import { useKejuaraan } from "../context/KejuaraanContext";

export function Home() {
  const { atletList } = useAtlet();
  const { prestasiList } = usePrestasi();
  const { kejuaraanList } = useKejuaraan();
  
  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <div className="relative rounded-xl overflow-hidden shadow-lg">
        <ImageWithFallback
          src="https://images.unsplash.com/photo-1772401750415-f24b461256f1?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzcG9ydCUyMHNob290aW5nJTIwcGFyY3RpY2V8ZW58MXx8fHwxNzczMjQ3Njc2fDA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral"
          alt="Shooting Range"
          className="w-full h-96 object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 to-black/40 flex items-center">
          <div className="container mx-auto px-8">
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-4">
              Selamat Datang di PERBAKIN Kota Banjarbaru
            </h2>
            <p className="text-xl text-white/90 max-w-2xl">
              Persatuan Menembak dan Berburu Indonesia Kota Banjarbaru - Membina atlet berprestasi
            </p>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-4">
            <div className="bg-red-100 p-3 rounded-full">
              <Users className="w-8 h-8 text-red-700" />
            </div>
            <div>
              <p className="text-gray-500 text-sm">Total Atlet</p>
              <p className="text-3xl font-bold text-gray-800">{atletList.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-4">
            <div className="bg-gray-200 p-3 rounded-full">
              <Trophy className="w-8 h-8 text-gray-900" />
            </div>
            <div>
              <p className="text-gray-500 text-sm">Prestasi</p>
              <p className="text-3xl font-bold text-gray-800">{prestasiList.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-4">
            <div className="bg-red-200 p-3 rounded-full">
              <Award className="w-8 h-8 text-red-800" />
            </div>
            <div>
              <p className="text-gray-500 text-sm">Kejuaraan</p>
              <p className="text-3xl font-bold text-gray-800">{kejuaraanList.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* About Section */}
      <div className="grid md:grid-cols-2 gap-8">
        <div className="bg-white rounded-lg shadow-md p-8">
          <div className="flex items-center gap-3 mb-4">
            <Target className="w-8 h-8 text-red-700" />
            <h3 className="text-2xl font-bold text-gray-800">Tentang Kami</h3>
          </div>
          <p className="text-gray-600 leading-relaxed mb-4">
            PERBAKIN (Persatuan Menembak dan Berburu Indonesia) Kota Banjarbaru adalah organisasi olahraga menembak yang berfokus pada pembinaan atlet-atlet berbakat di wilayah Banjarbaru dan sekitarnya.
          </p>
          <p className="text-gray-600 leading-relaxed">
            Kami berkomitmen untuk mengembangkan prestasi olahraga menembak melalui pelatihan yang terstruktur dan profesional, serta menyediakan fasilitas terbaik untuk atlet-atlet kami.
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-md p-8">
          <h3 className="text-2xl font-bold text-gray-800 mb-4">Cabang Olahraga</h3>
          <div className="space-y-3">
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
              <div className="w-2 h-2 bg-red-600 rounded-full"></div>
              <span className="text-gray-700">10M Air Pistol</span>
            </div>
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
              <div className="w-2 h-2 bg-red-600 rounded-full"></div>
              <span className="text-gray-700">10M Air Rifle</span>
            </div>
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
              <div className="w-2 h-2 bg-red-600 rounded-full"></div>
              <span className="text-gray-700">OutDoor</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}