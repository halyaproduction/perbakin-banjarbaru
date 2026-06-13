import image_f60abb40fe70c89f7183b611f4da423b29b853ca from 'figma:asset/f60abb40fe70c89f7183b611f4da423b29b853ca.png'
import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Shield, Target, Lock } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export function Login() {
  const navigate = useNavigate();
  const { login, isAuthenticated, isLoading } = useAuth();
  const [selectedRole, setSelectedRole] = useState<"admin" | "atlet" | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  // Redirect jika sudah authenticated
  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      navigate("/", { replace: true });
    }
  }, [isAuthenticated, isLoading, navigate]);

  // Show loading while checking auth
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 via-gray-100 to-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-red-700 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!selectedRole) {
      setError("Silakan pilih role terlebih dahulu");
      return;
    }

    // Untuk admin, gunakan username default "Admin"
    const loginUsername = selectedRole === "admin" ? "Admin" : username;

    const success = login(selectedRole, loginUsername, password);

    if (success) {
      navigate("/", { replace: true });
    } else {
      setError("Password Salah !");
      setPassword("");
    }
  };

  const handleRoleSelect = (role: "admin" | "atlet") => {
    setSelectedRole(role);
    setError("");
    setPassword("");
    
    // Jika atlet, langsung login tanpa perlu input nama
    if (role === "atlet") {
      const success = login("atlet", "Atlet", "");
      if (success) {
        navigate("/", { replace: true });
      }
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-gray-100 to-gray-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <img src={image_f60abb40fe70c89f7183b611f4da423b29b853ca} alt="PERBAKIN Logo" className="w-32 h-32 object-contain" />
          </div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">PERBAKIN BANJARBARU</h1>
          <p className="text-gray-600">Selamat Datang</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-center">Silakan Login</CardTitle>
          </CardHeader>
          <CardContent>
            {!selectedRole ? (
              // Pilihan Role
              <div className="space-y-4">
                <p className="text-center text-gray-600 mb-6">Pilih role Anda:</p>
                
                <Button
                  type="button"
                  onClick={() => handleRoleSelect("admin")}
                  className="w-full h-20 bg-gradient-to-r from-red-700 to-gray-900 hover:from-red-800 hover:to-black flex items-center justify-center gap-3"
                >
                  <Shield className="w-6 h-6" />
                  <div className="text-left">
                    <div className="font-bold text-lg">Admin</div>
                    <div className="text-xs opacity-90">Full akses sistem</div>
                  </div>
                </Button>

                <Button
                  type="button"
                  onClick={() => handleRoleSelect("atlet")}
                  className="w-full h-20 bg-gradient-to-r from-gray-700 to-red-600 hover:from-gray-800 hover:to-red-700 flex items-center justify-center gap-3"
                >
                  <Target className="w-6 h-6" />
                  <div className="text-left">
                    <div className="font-bold text-lg">Atlet</div>
                    <div className="text-xs opacity-90">Akses terbatas</div>
                  </div>
                </Button>
              </div>
            ) : (
              // Form Login
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Role Badge */}
                <div className="flex items-center justify-center gap-2 p-3 bg-gradient-to-r from-red-50 to-gray-100 rounded-lg border border-red-200">
                  <Shield className="w-5 h-5 text-red-700" />
                  <span className="font-semibold text-red-700">Login sebagai Admin</span>
                </div>

                {/* Password (hanya untuk admin) */}
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type="password"
                      placeholder="Masukkan password admin"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      autoFocus
                    />
                    <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  </div>
                </div>

                {/* Error Message */}
                {error && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-sm text-red-700">{error}</p>
                  </div>
                )}

                {/* Info untuk Atlet */}
                {selectedRole === "atlet" && (
                  <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm text-blue-700">
                      ℹ️ Atlet memiliki akses terbatas (view only)
                    </p>
                  </div>
                )}

                {/* Buttons */}
                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setSelectedRole(null);
                      setUsername("");
                      setPassword("");
                      setError("");
                    }}
                    className="flex-1"
                  >
                    Kembali
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1 bg-gradient-to-r from-red-700 to-gray-900 hover:from-red-800 hover:to-black"
                  >
                    Login
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>

        {/* Footer */}
        <p className="text-center text-sm text-gray-600 mt-6">
          © 2024 PERBAKIN Banjarbaru - Persatuan Menembak dan Berburu Indonesia
        </p>
      </div>
    </div>
  );
}