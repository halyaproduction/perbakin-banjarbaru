import { ReactNode } from "react";
import { AuthProvider } from "./context/AuthContext";
import { AtletProvider } from "./context/AtletContext";
import { SkorProvider } from "./context/SkorContext";
import { PrestasiProvider } from "./context/PrestasiContext";
import { KejuaraanProvider } from "./context/KejuaraanContext";
import { AbsensiProvider } from "./context/AbsensiContext";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <AtletProvider>
        <SkorProvider>
          <PrestasiProvider>
            <KejuaraanProvider>
              <AbsensiProvider>
                {children}
              </AbsensiProvider>
            </KejuaraanProvider>
          </PrestasiProvider>
        </SkorProvider>
      </AtletProvider>
    </AuthProvider>
  );
}