import image_f60abb40fe70c89f7183b611f4da423b29b853ca from 'figma:asset/f60abb40fe70c89f7183b611f4da423b29b853ca.png'
import { Outlet, useLocation, useNavigate } from "react-router";
import { Target, Home, Users, TrendingUp, Eye, Trophy, Award, LogOut, Shield, User, Menu, X, RefreshCw, CalendarCheck, FileText } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Button } from "./ui/button";
import { useState, useEffect } from "react";
import { useAtlet } from "../context/AtletContext";
import { useSkor } from "../context/SkorContext";
import { useKejuaraan } from "../context/KejuaraanContext";
import { usePrestasi } from "../context/PrestasiContext";
import { useAbsensi } from "../context/AbsensiContext";
import { AutoAlphaScheduler } from "./AutoAlphaScheduler";
import { Toaster } from "./ui/sonner";

export function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { role, username, logout } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  
  useEffect(() => {
    console.log('Layout mounted');
  }, []);
  
  const { refreshData: refreshAtlet } = useAtlet();
  const { refreshData: refreshSkor } = useSkor();
  const { refreshData: refreshKejuaraan } = useKejuaraan();
  const { refreshData: refreshPrestasi } = usePrestasi();
  const { refreshData: refreshAbsensi } = useAbsensi();
  
  const isActive = (path: string) => {
    return location.pathname === path;
  };

  const handleNavigation = (path: string) => {
    navigate(path);
    setIsMobileMenuOpen(false);
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
    setIsMobileMenuOpen(false);
  };

  const handleRefreshAll = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([
        refreshAtlet(),
        refreshSkor(),
        refreshKejuaraan(),
        refreshPrestasi(),
        refreshAbsensi()
      ]);
    } catch (error) {
      console.error("Error refreshing data:", error);
    } finally {
      setTimeout(() => setIsRefreshing(false), 500);
    }
  };

  const isAdmin = role === "admin";

  return (
    <>
      <AutoAlphaScheduler />
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <header className="bg-gradient-to-r from-red-700 via-red-800 to-gray-900 text-white shadow-lg">
          <div className="container mx-auto px-4 py-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img src={image_f60abb40fe70c89f7183b611f4da423b29b853ca} alt="PERBAKIN Logo" className="w-20 h-20 object-contain" />
                <div>
                  <h1 className="text-3xl font-bold">PERBAKIN BANJARBARU</h1>
                  <p className="text-red-100 text-sm">Persatuan Menembak dan Berburu Indonesia</p>
                </div>
              </div>
              
              {/* User Info & Logout - Desktop Only */}
              <div className="hidden md:flex items-center gap-4">
                <div className="flex items-center gap-2 bg-white/10 px-4 py-2 rounded-lg">
                  {isAdmin ? (
                    <Shield className="w-5 h-5" />
                  ) : (
                    <User className="w-5 h-5" />
                  )}
                  <div className="text-right">
                    <p className="text-xs text-red-100">{isAdmin ? "Admin" : "Atlet"}</p>
                    <p className="font-semibold">{username}</p>
                  </div>
                </div>
                <Button
                  onClick={handleRefreshAll}
                  disabled={isRefreshing}
                  variant="outline"
                  size="sm"
                  className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                >
                  <RefreshCw className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                  Refresh Data
                </Button>
                <Button
                  onClick={handleLogout}
                  variant="outline"
                  className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Logout
                </Button>
              </div>
              
              {/* Mobile Menu Button */}
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="md:hidden text-white p-2 hover:bg-white/10 rounded-lg"
              >
                {isMobileMenuOpen ? (
                  <X className="w-6 h-6" />
                ) : (
                  <Menu className="w-6 h-6" />
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Mobile Sidebar Menu */}
        {isMobileMenuOpen && (
          <>
            {/* Overlay */}
            <div 
              className="fixed inset-0 bg-black/50 z-40 md:hidden"
              onClick={() => setIsMobileMenuOpen(false)}
            />
            
            {/* Sidebar */}
            <div className="fixed top-0 right-0 h-full w-80 bg-white shadow-2xl z-50 md:hidden overflow-y-auto">
              <div className="p-6">
                {/* Close Button */}
                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="absolute top-4 right-4 p-2 hover:bg-gray-100 rounded-lg"
                >
                  <X className="w-6 h-6 text-gray-600" />
                </button>
                
                {/* User Info */}
                <div className="mb-6 pt-2">
                  <div className="flex items-center gap-3 bg-gradient-to-r from-red-700 to-red-800 text-white p-4 rounded-lg">
                    {isAdmin ? (
                      <Shield className="w-8 h-8" />
                    ) : (
                      <User className="w-8 h-8" />
                    )}
                    <div>
                      <p className="text-sm text-red-100">{isAdmin ? "Admin" : "Atlet"}</p>
                      <p className="font-bold text-lg">{username}</p>
                    </div>
                  </div>
                </div>
                
                {/* Navigation Menu */}
                <nav className="space-y-2">
                  <button
                    onClick={() => handleNavigation("/")}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${
                      isActive("/")
                        ? "bg-red-50 text-red-700"
                        : "text-gray-700 hover:bg-gray-100"
                    }`}
                  >
                    <Home className="w-5 h-5" />
                    Home
                  </button>
                  
                  <button
                    onClick={() => handleNavigation("/data-atlet")}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${
                      isActive("/data-atlet")
                        ? "bg-red-50 text-red-700"
                        : "text-gray-700 hover:bg-gray-100"
                    }`}
                  >
                    <Users className="w-5 h-5" />
                    Data Atlet
                  </button>
                  
                  <button
                    onClick={() => handleNavigation("/absensi")}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${
                      isActive("/absensi")
                        ? "bg-red-50 text-red-700"
                        : "text-gray-700 hover:bg-gray-100"
                    }`}
                  >
                    <CalendarCheck className="w-5 h-5" />
                    Absensi
                  </button>
                  
                  {isAdmin && (
                    <button
                      onClick={() => handleNavigation("/skoring")}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${
                        isActive("/skoring")
                          ? "bg-red-50 text-red-700"
                          : "text-gray-700 hover:bg-gray-100"
                      }`}
                    >
                      <TrendingUp className="w-5 h-5" />
                      Input Skor
                    </button>
                  )}
                  
                  <button
                    onClick={() => handleNavigation("/monitoring-air-pistol")}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${
                      isActive("/monitoring-air-pistol")
                        ? "bg-gray-100 text-gray-900"
                        : "text-gray-700 hover:bg-gray-100"
                    }`}
                  >
                    <Eye className="w-5 h-5" />
                    Monitoring Pistol
                  </button>
                  
                  <button
                    onClick={() => handleNavigation("/monitoring-air-rifle")}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${
                      isActive("/monitoring-air-rifle")
                        ? "bg-red-50 text-red-700"
                        : "text-gray-700 hover:bg-gray-100"
                    }`}
                  >
                    <Eye className="w-5 h-5" />
                    Monitoring Rifle
                  </button>
                  
                  <button
                    onClick={() => handleNavigation("/rekapan-monitoring")}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${
                      isActive("/rekapan-monitoring")
                        ? "bg-blue-50 text-blue-700"
                        : "text-gray-700 hover:bg-gray-100"
                    }`}
                  >
                    <FileText className="w-5 h-5" />
                    Rekapan Monitoring
                  </button>
                  
                  <button
                    onClick={() => handleNavigation("/kejuaraan")}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${
                      isActive("/kejuaraan")
                        ? "bg-gray-100 text-gray-900"
                        : "text-gray-700 hover:bg-gray-100"
                    }`}
                  >
                    <Award className="w-5 h-5" />
                    Kejuaraan
                  </button>
                  
                  <button
                    onClick={() => handleNavigation("/prestasi")}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${
                      isActive("/prestasi")
                        ? "bg-red-50 text-red-700"
                        : "text-gray-700 hover:bg-gray-100"
                    }`}
                  >
                    <Trophy className="w-5 h-5" />
                    Prestasi
                  </button>
                </nav>
                
                {/* Logout Button */}
                <div className="mt-6 pt-6 border-t border-gray-200 space-y-2">
                  <Button
                    onClick={handleRefreshAll}
                    disabled={isRefreshing}
                    variant="outline"
                    className="w-full bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100"
                  >
                    <RefreshCw className={`w-5 h-5 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                    Refresh Data
                  </Button>
                  <Button
                    onClick={handleLogout}
                    variant="outline"
                    className="w-full bg-red-50 border-red-200 text-red-700 hover:bg-red-100"
                  >
                    <LogOut className="w-5 h-5 mr-2" />
                    Logout
                  </Button>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Navigation - Desktop Only */}
        <nav className="hidden md:block bg-white shadow-md sticky top-0 z-10">
          <div className="container mx-auto px-4">
            <div className="flex gap-1">
              <button
                onClick={() => handleNavigation("/")}
                className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors ${
                  isActive("/")
                    ? "text-red-700 border-b-2 border-red-700 bg-red-50"
                    : "text-gray-600 hover:text-red-700 hover:bg-gray-50"
                }`}
              >
                <Home className="w-5 h-5" />
                Home
              </button>
              <button
                onClick={() => handleNavigation("/data-atlet")}
                className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors ${
                  isActive("/data-atlet")
                    ? "text-red-700 border-b-2 border-red-700 bg-red-50"
                    : "text-gray-600 hover:text-red-700 hover:bg-gray-50"
                }`}
              >
                <Users className="w-5 h-5" />
                Data Atlet
              </button>
              <button
                onClick={() => handleNavigation("/absensi")}
                className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors ${
                  isActive("/absensi")
                    ? "text-red-700 border-b-2 border-red-700 bg-red-50"
                    : "text-gray-600 hover:text-red-700 hover:bg-gray-50"
                }`}
              >
                <CalendarCheck className="w-5 h-5" />
                Absensi
              </button>
              {isAdmin && (
                <button
                  onClick={() => handleNavigation("/skoring")}
                  className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors ${
                    isActive("/skoring")
                      ? "text-red-700 border-b-2 border-red-700 bg-red-50"
                      : "text-gray-600 hover:text-red-700 hover:bg-gray-50"
                  }`}
                >
                  <TrendingUp className="w-5 h-5" />
                  Input Skor
                </button>
              )}
              <button
                onClick={() => handleNavigation("/monitoring-air-pistol")}
                className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors ${
                  isActive("/monitoring-air-pistol")
                    ? "text-gray-900 border-b-2 border-gray-900 bg-gray-100"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                }`}
              >
                <Eye className="w-5 h-5" />
                Monitoring Pistol
              </button>
              <button
                onClick={() => handleNavigation("/monitoring-air-rifle")}
                className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors ${
                  isActive("/monitoring-air-rifle")
                    ? "text-red-700 border-b-2 border-red-700 bg-red-50"
                    : "text-gray-600 hover:text-red-700 hover:bg-gray-50"
                }`}
              >
                <Eye className="w-5 h-5" />
                Monitoring Rifle
              </button>
              <button
                onClick={() => handleNavigation("/rekapan-monitoring")}
                className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors ${
                  isActive("/rekapan-monitoring")
                    ? "text-blue-700 border-b-2 border-blue-700 bg-blue-50"
                    : "text-gray-600 hover:text-blue-700 hover:bg-gray-50"
                }`}
              >
                <FileText className="w-5 h-5" />
                Rekapan Monitoring
              </button>
              <button
                onClick={() => handleNavigation("/kejuaraan")}
                className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors ${
                  isActive("/kejuaraan")
                    ? "text-gray-900 border-b-2 border-gray-900 bg-gray-100"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                }`}
              >
                <Award className="w-5 h-5" />
                Kejuaraan
              </button>
              <button
                onClick={() => handleNavigation("/prestasi")}
                className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors ${
                  isActive("/prestasi")
                    ? "text-red-700 border-b-2 border-red-700 bg-red-50"
                    : "text-gray-600 hover:text-red-700 hover:bg-gray-50"
                }`}
              >
                <Trophy className="w-5 h-5" />
                Prestasi
              </button>
            </div>
          </div>
        </nav>

        {/* Main Content */}
        <main className="container mx-auto px-4 py-8">
          <Outlet />
        </main>

        {/* Footer */}
        <footer className="bg-gradient-to-r from-gray-900 to-red-900 text-white mt-12">
          <div className="container mx-auto px-4 py-6">
            <div className="text-center text-gray-300 text-sm">
              <p>&copy; 2026 PERBAKIN Banjarbaru. All rights reserved.</p>
            </div>
          </div>
        </footer>
      </div>
      
      {/* Toast Notifications */}
      <Toaster position="top-right" richColors />
    </>
  );
}