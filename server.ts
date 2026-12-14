import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY belum dikonfigurasi pada environment server.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function mapGeminiError(error: unknown): { status: number; message: string } {
  const msg = error instanceof Error ? error.message : String(error);
  const lower = msg.toLowerCase();

  if (lower.includes("api_key_invalid") || lower.includes("permission_denied") || lower.includes("403") || lower.includes("401")) {
    return {
      status: 403,
      message: "Kunci API Gemini tidak valid atau belum dipilih. Silakan periksa panel Settings > Secrets.",
    };
  }
  if (lower.includes("resource_exhausted") || lower.includes("429") || lower.includes("quota")) {
    return {
      status: 429,
      message: "Kuota permintaan AI sedang penuh (429). Coba beberapa saat lagi atau periksa kuota API key Anda.",
    };
  }
  if (lower.includes("not_found") || lower.includes("404")) {
    return {
      status: 404,
      message: "Model AI tidak ditemukan. Silakan hubungi pengelola aplikasi.",
    };
  }
  return {
    status: 500,
    message: msg || "Terjadi kesalahan saat memproses permintaan ke AI.",
  };
}

app.post("/api/optimize-prompt", async (req, res) => {
  try {
    const {
      goal,
      basePrompt,
      roles,
      mode,
      outputLanguage,
      tone,
      outputFormat,
      adversarialVerification = true,
    } = req.body ?? {};

    if (!goal || typeof goal !== "string" || !goal.trim()) {
      res.status(400).json({ error: "Tujuan proyek wajib diisi sebelum mengoptimalkan prompt." });
      return;
    }

    const ai = getGeminiClient();

    const systemInstruction = `Anda adalah seorang Grandmaster Meta-Prompt Architect & Distinguished Systems Fellow (kaliber 0,1% teratas dunia, pengalaman 20+ tahun).
Tugas Anda adalah menyempurnakan sebuah Master Prompt gabungan Multi-AI agar seluruh unit AI di dalamnya bertindak pada **tingkat Grandmaster / Master (jauh di atas Senior)** dan mengerjakan **seluruh tugas masing-masing secara sangat detail, mendalam dari first-principles, berstandar produksi, dan tanpa jalan pintas**.

Aturan ketat:
1. Pertahankan seluruh struktur Dewan Grandmaster Multi-AI (Hukum Eksekusi Grandmaster Anti-Ringkasan Dangkal, ${
      adversarialVerification
        ? "Protokol Puncak 4-Pass Multi-Pass Adversarial Verification & Tree-of-Thought, "
        : ""
    }Peran Grandmaster/Fellow tiap Unit AI, Sub-Tugas Bernomor yang Mendalam, Protokol Serah-Terima Lintas Unit, dan Struktur Keluaran Wajib).
2. Perdalam rincian tugas setiap unit AI agar langsung spesifik terhadap domain dan tujuan pengguna—tambahkan analisis orde ke-2/ke-3, parameter teknis eksak, edge-case kritis, dan format sub-prompt lintas modalitas yang siap tempel (termasuk Prompt Eksekusi Antigravity/Bolt/Lovable jika unit Pembangun Aplikasi aktif, komposisi/lensa/hex untuk AI Gambar, shot-list per detik untuk AI Video, cue SFX & BPM untuk Audio, serta modul/keamanan OWASP untuk AI Coding).
3. Pastikan Master Prompt melarang keras placeholder kosong ("TODO", "isi sendiri", jawaban normatif) dan mewajibkan eksekusi tuntas di tiap unit.
4. Tulis prompt hasil optimasi sesuai bahasa yang diminta (${outputLanguage || "Bahasa Indonesia"}).
5. Keluarkan HANYA teks Master Prompt final yang siap disalin dan dipakai (tanpa basa-basi pembuka atau penutup di luar prompt).`;

    const userContent = `Tujuan Pengguna:
${goal.trim()}

Mode Orkestrasi: ${mode || "Dewan Grandmaster Paralel"}
Protokol Multi-Pass Adversarial Verification: ${adversarialVerification ? "AKTIF (Wajib 4-Pass Tree-of-Thought, Debat Lintas Unit, Self-Critique, Sintesis)" : "Nonaktif"}
Unit Grandmaster AI yang Digabungkan: ${Array.isArray(roles) && roles.length > 0 ? roles.join(", ") : "Semua Unit Grandmaster AI"}
Bahasa Output Prompt: ${outputLanguage || "Bahasa Indonesia"}
Gaya Nada: ${tone || "Eksekutif & Tegas"}
Format Output Target: ${outputFormat || "Markdown Terstruktur"}

Draf Master Prompt Awal:
${typeof basePrompt === "string" ? basePrompt : ""}

Buatlah versi Master Prompt tingkat Grandmaster (di atas Senior) yang jauh lebih tajam, mendalam, dan menuntut setiap unit AI menghasilkan kualitas puncak dunia.`;

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: userContent,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.XHIGH },
      },
    });

    const optimizedPrompt = response.text?.trim();
    if (!optimizedPrompt) {
      res.status(502).json({ error: "Model tidak mengembalikan teks prompt. Silakan coba lagi." });
      return;
    }

    res.json({ optimizedPrompt });
  } catch (error) {
    console.error("Error /api/optimize-prompt:", error);
    const mapped = mapGeminiError(error);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post("/api/test-prompt", async (req, res) => {
  try {
    const { prompt, sampleInput } = req.body ?? {};

    if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
      res.status(400).json({ error: "Prompt tidak boleh kosong." });
      return;
    }

    const ai = getGeminiClient();

    const fullContents = sampleInput && typeof sampleInput === "string" && sampleInput.trim()
      ? `${prompt.trim()}\n\n---\nKONTEKS / MASUKAN TAMBAHAN UNTUK DIUJI:\n${sampleInput.trim()}`
      : prompt.trim();

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: fullContents,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
      },
    });

    const output = response.text?.trim();
    if (!output) {
      res.status(502).json({ error: "Tidak ada respons yang dihasilkan oleh model." });
      return;
    }

    res.json({ output });
  } catch (error) {
    console.error("Error /api/test-prompt:", error);
    const mapped = mapGeminiError(error);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === "production";

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`SintesisAI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
