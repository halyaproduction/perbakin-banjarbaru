import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";
const app = new Hono();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Health check endpoint
app.get("/make-server-36820f0a/health", (c) => {
  return c.json({ status: "ok" });
});

// ===== ATLET ROUTES =====
app.get("/make-server-36820f0a/atlet", async (c) => {
  try {
    const atletList = await kv.getByPrefix("atlet:");
    return c.json({ success: true, data: atletList });
  } catch (error) {
    console.log("Error fetching atlet data:", error);
    return c.json({ success: false, error: String(error) }, 500);
  }
});

app.post("/make-server-36820f0a/atlet", async (c) => {
  try {
    const atlet = await c.req.json();
    await kv.set(`atlet:${atlet.id}`, atlet);
    return c.json({ success: true, data: atlet });
  } catch (error) {
    console.log("Error adding atlet:", error);
    return c.json({ success: false, error: String(error) }, 500);
  }
});

app.put("/make-server-36820f0a/atlet/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const atlet = await c.req.json();
    await kv.set(`atlet:${id}`, atlet);
    return c.json({ success: true, data: atlet });
  } catch (error) {
    console.log("Error updating atlet:", error);
    return c.json({ success: false, error: String(error) }, 500);
  }
});

app.delete("/make-server-36820f0a/atlet/:id", async (c) => {
  try {
    const id = c.req.param("id");
    await kv.del(`atlet:${id}`);
    return c.json({ success: true });
  } catch (error) {
    console.log("Error deleting atlet:", error);
    return c.json({ success: false, error: String(error) }, 500);
  }
});

// ===== SKOR ROUTES =====
app.get("/make-server-36820f0a/skor", async (c) => {
  try {
    const skorList = await kv.getByPrefix("skor:");
    return c.json({ success: true, data: skorList });
  } catch (error) {
    console.log("Error fetching skor data:", error);
    return c.json({ success: false, error: String(error) }, 500);
  }
});

app.post("/make-server-36820f0a/skor", async (c) => {
  try {
    const skor = await c.req.json();
    await kv.set(`skor:${skor.id}`, skor);
    return c.json({ success: true, data: skor });
  } catch (error) {
    console.log("Error adding skor:", error);
    return c.json({ success: false, error: String(error) }, 500);
  }
});

app.delete("/make-server-36820f0a/skor/:id", async (c) => {
  try {
    const id = c.req.param("id");
    await kv.del(`skor:${id}`);
    return c.json({ success: true });
  } catch (error) {
    console.log("Error deleting skor:", error);
    return c.json({ success: false, error: String(error) }, 500);
  }
});

// ===== SKOR MIGRATION ROUTE =====
app.post("/make-server-36820f0a/skor/migrate-kategori", async (c) => {
  try {
    const skorList = await kv.getByPrefix("skor:");
    let migratedCount = 0;
    
    for (const skor of skorList) {
      let needsUpdate = false;
      let updatedSkor = { ...skor };
      
      // Migrate "Air Pistol 10M" to "10M Air Pistol"
      if (skor.kategori === "Air Pistol 10M") {
        updatedSkor.kategori = "10M Air Pistol";
        needsUpdate = true;
      }
      
      // Migrate "Air Rifle 10M" to "10M Air Rifle"
      if (skor.kategori === "Air Rifle 10M") {
        updatedSkor.kategori = "10M Air Rifle";
        needsUpdate = true;
      }
      
      if (needsUpdate) {
        await kv.set(`skor:${skor.id}`, updatedSkor);
        migratedCount++;
      }
    }
    
    return c.json({ 
      success: true, 
      message: `Migrated ${migratedCount} records`,
      migratedCount 
    });
  } catch (error) {
    console.log("Error migrating skor data:", error);
    return c.json({ success: false, error: String(error) }, 500);
  }
});

// ===== KEJUARAAN ROUTES =====
app.get("/make-server-36820f0a/kejuaraan", async (c) => {
  try {
    const kejuaraanList = await kv.getByPrefix("kejuaraan:");
    return c.json({ success: true, data: kejuaraanList });
  } catch (error) {
    console.log("Error fetching kejuaraan data:", error);
    return c.json({ success: false, error: String(error) }, 500);
  }
});

app.post("/make-server-36820f0a/kejuaraan", async (c) => {
  try {
    const kejuaraan = await c.req.json();
    await kv.set(`kejuaraan:${kejuaraan.id}`, kejuaraan);
    return c.json({ success: true, data: kejuaraan });
  } catch (error) {
    console.log("Error adding kejuaraan:", error);
    return c.json({ success: false, error: String(error) }, 500);
  }
});

app.delete("/make-server-36820f0a/kejuaraan/:id", async (c) => {
  try {
    const id = c.req.param("id");
    await kv.del(`kejuaraan:${id}`);
    return c.json({ success: true });
  } catch (error) {
    console.log("Error deleting kejuaraan:", error);
    return c.json({ success: false, error: String(error) }, 500);
  }
});

// ===== PRESTASI ROUTES =====
app.get("/make-server-36820f0a/prestasi", async (c) => {
  try {
    const prestasiList = await kv.getByPrefix("prestasi:");
    return c.json({ success: true, data: prestasiList });
  } catch (error) {
    console.log("Error fetching prestasi data:", error);
    return c.json({ success: false, error: String(error) }, 500);
  }
});

app.post("/make-server-36820f0a/prestasi", async (c) => {
  try {
    const prestasi = await c.req.json();
    await kv.set(`prestasi:${prestasi.id}`, prestasi);
    return c.json({ success: true, data: prestasi });
  } catch (error) {
    console.log("Error adding prestasi:", error);
    return c.json({ success: false, error: String(error) }, 500);
  }
});

app.delete("/make-server-36820f0a/prestasi/:id", async (c) => {
  try {
    const id = c.req.param("id");
    await kv.del(`prestasi:${id}`);
    return c.json({ success: true });
  } catch (error) {
    console.log("Error deleting prestasi:", error);
    return c.json({ success: false, error: String(error) }, 500);
  }
});

// ===== ABSENSI ROUTES =====
app.get("/make-server-36820f0a/absensi", async (c) => {
  try {
    const absensiList = await kv.getByPrefix("absensi:");
    return c.json({ success: true, data: absensiList });
  } catch (error) {
    console.log("Error fetching absensi data:", error);
    return c.json({ success: false, error: String(error) }, 500);
  }
});

app.post("/make-server-36820f0a/absensi", async (c) => {
  try {
    const absensi = await c.req.json();
    await kv.set(`absensi:${absensi.id}`, absensi);
    return c.json({ success: true, data: absensi });
  } catch (error) {
    console.log("Error adding absensi:", error);
    return c.json({ success: false, error: String(error) }, 500);
  }
});

app.put("/make-server-36820f0a/absensi/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const absensi = await c.req.json();
    await kv.set(`absensi:${id}`, absensi);
    return c.json({ success: true, data: absensi });
  } catch (error) {
    console.log("Error updating absensi:", error);
    return c.json({ success: false, error: String(error) }, 500);
  }
});

app.delete("/make-server-36820f0a/absensi/:id", async (c) => {
  try {
    const id = c.req.param("id");
    await kv.del(`absensi:${id}`);
    return c.json({ success: true });
  } catch (error) {
    console.log("Error deleting absensi:", error);
    return c.json({ success: false, error: String(error) }, 500);
  }
});

// Auto-generate Alpha untuk atlet yang tidak absen dalam 24 jam
app.post("/make-server-36820f0a/absensi/auto-alpha", async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const mode = body.mode || "yesterday"; // "yesterday" or "today"
    
    const atletList = await kv.getByPrefix("atlet:");
    const absensiList = await kv.getByPrefix("absensi:");
    
    const today = new Date();
    let targetDate: Date;
    let targetDateStr: string;
    
    if (mode === "today") {
      // Mode untuk admin: cek hari ini
      targetDate = today;
      targetDateStr = today.toISOString().split("T")[0];
    } else {
      // Mode auto: cek kemarin (24 jam yang lalu)
      targetDate = new Date(today);
      targetDate.setDate(targetDate.getDate() - 1);
      targetDateStr = targetDate.toISOString().split("T")[0];
    }
    
    const generatedAlpha = [];
    
    // Check setiap atlet
    for (const atlet of atletList) {
      // ✅ CEK TANGGAL PENDAFTARAN ATLET
      // Auto-Alpha HANYA berjalan untuk tanggal setelah atlet terdaftar
      if (atlet.tanggalDaftar) {
        const tanggalDaftarAtlet = new Date(atlet.tanggalDaftar);
        const targetDateTime = new Date(targetDateStr);
        
        // Reset waktu ke 00:00:00 untuk perbandingan tanggal saja
        tanggalDaftarAtlet.setHours(0, 0, 0, 0);
        targetDateTime.setHours(0, 0, 0, 0);
        
        // Skip jika target date sebelum atau sama dengan tanggal pendaftaran
        // Auto-Alpha mulai berlaku SETELAH hari pendaftaran (H+1)
        if (targetDateTime <= tanggalDaftarAtlet) {
          console.log(`⏭️ Skip Alpha untuk ${atlet.nama}: Target date ${targetDateStr} belum melewati tanggal daftar ${atlet.tanggalDaftar}`);
          continue;
        }
      } else {
        // Jika tidak ada tanggalDaftar, anggap atlet lama dan tetap generate
        console.log(`⚠️ Atlet ${atlet.nama} tidak memiliki tanggalDaftar, diasumsikan atlet lama`);
      }
      
      // ✅ CEK ABSENSI DALAM 24 JAM (pada tanggal target)
      // Cek apakah atlet sudah absen pada tanggal target
      const hasAbsen = absensiList.some(
        (absensi) =>
          absensi.namaAtlet === atlet.nama &&
          absensi.tanggal === targetDateStr
      );
      
      // ✅ GENERATE ALPHA jika tidak ada absensi dalam 24 jam (tanggal target)
      if (!hasAbsen) {
        const alphaAbsensi = {
          id: `alpha-${atlet.id}-${Date.now()}-${Math.random()}`,
          namaAtlet: atlet.nama,
          tanggal: targetDateStr,
          waktu: "23:59",
          status: "Alpha",
          keterangan: mode === "today" 
            ? "Alpha: Tidak mengisi absensi hari ini (24 jam)" 
            : "Auto-generated: Tidak mengisi absensi dalam 24 jam",
          kategori: "10M Air Pistol", // Default kategori untuk auto-generated
        };
        
        await kv.set(`absensi:${alphaAbsensi.id}`, alphaAbsensi);
        generatedAlpha.push(alphaAbsensi);
        console.log(`✅ Generated Alpha untuk ${atlet.nama} pada ${targetDateStr}`);
      }
    }
    
    console.log(`📊 Auto-Alpha Summary: ${generatedAlpha.length} records untuk ${targetDateStr}, mode: ${mode}`);
    
    return c.json({ 
      success: true, 
      message: `Generated ${generatedAlpha.length} Alpha records for ${targetDateStr}`,
      data: generatedAlpha,
      targetDate: targetDateStr,
      mode: mode
    });
  } catch (error) {
    console.log("Error generating auto-alpha:", error);
    return c.json({ success: false, error: String(error) }, 500);
  }
});

Deno.serve(app.fetch);