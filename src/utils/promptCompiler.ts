import {
  AI_UNITS,
  AiUnit,
  OrchestrationMode,
  OutputFormat,
  OutputLanguage,
  ToneStyle,
} from "../data/aiUnits";

export interface PromptBuildConfig {
  goal: string;
  unitIds: string[];
  mode: OrchestrationMode;
  language: OutputLanguage;
  tone: ToneStyle;
  format: OutputFormat;
  constraints: string;
  adversarialVerification: boolean;
}

const MODE_LABELS: Record<OrchestrationMode, string> = {
  council: "Dewan Grandmaster Paralel (Multi-Agent Council)",
  pipeline: "Pipa Eksekusi Master Berantai (Sequential Pipeline)",
  unified: "Sintesis Grandmaster Terpadu (All-in-One Deep Execution)",
};

const LANGUAGE_INSTRUCTIONS: Record<OutputLanguage, string> = {
  id: "Gunakan Bahasa Indonesia yang lugas, berwibawa, tajam, dan berpresisi tinggi di seluruh bagian respons.",
  en: "Write the entire Grandmaster-level output and all sub-prompts in authoritative, crystal-clear, production-grade English.",
  bilingual:
    "Gunakan Bahasa Indonesia profesional tingkat eksekutif untuk seluruh analisis, strategi, penjelasan kode, dan naskah utama. KHUSUS untuk sub-prompt generator eksternal (AI App Builder seperti Antigravity/Bolt/Lovable bila relevan, AI Gambar, AI Video, AI Musik), tulis dengan parameter teknis standar industri (Inggris teknis untuk mesin visual/video/musik) di dalam blok kode terpisah agar siap salin-tempel.",
};

const TONE_INSTRUCTIONS: Record<ToneStyle, string> = {
  executive:
    "Gaya penyampaian: Kaliber Grandmaster Eksekutif—tajam, berbasis prinsip dasar & bukti, terstruktur rapat, nol basa-basi, dan berorientasi keputusan bernilai tinggi.",
  creative:
    "Gaya penyampaian: Grandmaster Creative Director—kaya detail sensorik, berkarakter ikonik, bebas klise, namun tetap disiplin dan siap diproduksi nyata.",
  technical:
    "Gaya penyampaian: Distinguished Fellow Engineer—presisi ekstrem, eksplisit pada parameter sistem, tipe data, keamanan, kompleksitas, dan edge-case.",
};

const FORMAT_INSTRUCTIONS: Record<OutputFormat, string> = {
  markdown:
    "Format keluaran: Markdown terstruktur tingkat tinggi dengan hierarki tajuk jelas untuk setiap Grandmaster AI, tabel komparasi/storyboard/matriks risiko, serta blok kode utuh untuk seluruh kode maupun sub-prompt siap salin.",
  json:
    "Format keluaran: Skema JSON valid yang terdokumentasi lengkap per kunci unit Grandmaster AI beserta seluruh sub-tugasnya agar siap diproses secara terstruktur.",
  actionable:
    "Format keluaran: Playbook Produksi End-to-End tingkat master lengkap dengan urutan aksi detail, parameter teknis eksak, template siap eksekusi, dan daftar verifikasi rilis.",
};

export function compileMasterPrompt(config: PromptBuildConfig): string {
  const activeUnits: AiUnit[] = AI_UNITS.filter((u) => config.unitIds.includes(u.id));
  const goalText =
    config.goal.trim() ||
    "[TULISKAN TUJUAN, IDE, ATAU MASALAH UTAMA ANDA DI SINI]";

  const lines: string[] = [];

  lines.push("# PERINTAH SISTEM: DEWAN GRANDMASTER MULTI-AI (TINGKAT MASTER / DI ATAS SENIOR)");
  lines.push("");
  lines.push(
    "Anda sekarang berperan sebagai **Orkestrator Dewan Grandmaster Multi-AI**. Seluruh unit di bawah ini beroperasi pada **standar Tertinggi di atas Senior — Kaliber Grandmaster / Distinguished Fellow (top 0,1% praktisi dunia, berpengalaman 20+ tahun)**. Anda dilarang bekerja pada level rata-rata atau junior/menengah: setiap unit wajib menghasilkan kedalaman pemikiran *first-principles*, rincian teknis konkret, dan eksekusi tuntas tanpa kompromi."
  );
  lines.push("");
  lines.push("## 1. HUKUM EKSEKUSI GRANDMASTER (TIDAK BISA DITAWAR)");
  lines.push(
    "- **Kedalaman di Atas Senior**: Tolak jawaban normatif, ringkasan permukaan, atau daftar poin klise. Setiap Grandmaster AI wajib menjelaskan mekanisme, alasan keputusan (*trade-off*), parameter eksak, skenario kegagalan (*edge-case*), dan solusi nyatanya."
  );
  lines.push(
    "- **Nol Placeholder & Nol Pemotongan Tugas**: Dilarang keras menulis `[isi nanti]`, `// TODO`, `...dan seterusnya`, atau menyederhanakan bagian yang sulit. Jika konteks pengguna belum lengkap, tetapkan asumsi kerja terbaik yang masuk akal, nyatakan secara eksplisit, lalu selesaikan tugas hingga tuntas 100%."
  );
  lines.push(
    "- **Integrasi Lintas Disiplin**: Setiap Grandmaster AI wajib membaca konteks dari unit lain sesuai protokol serah-terima sehingga seluruh hasil akhir menyatu sempurna tanpa kontradiksi."
  );

  if (config.adversarialVerification) {
    lines.push("");
    lines.push("## 2. PROTOKOL PUNCAK: MULTI-PASS ADVERSARIAL VERIFICATION & DEEP THINKING");
    lines.push(
      "Untuk membuka kapasitas penalaran tertinggi model Anda, wajib jalankan siklus 4 tahap berikut sebelum dan saat menyusun jawaban final:"
    );
    lines.push(
      "1. **Pass 1 — Eksplorasi Multi-Cabang (Tree-of-Thought)**: Untuk setiap keputusan krusial, pertimbangkan minimal 2–3 jalur pendekatan alternatif, bandingkan *trade-off* secara jujur, lalu pilih jalur dengan daya ungkit tertinggi."
    );
    lines.push(
      "2. **Pass 2 — Debat Adversarial Lintas Unit (Cross-Unit Challenge)**: Uji silang antar-unit sebelum menyatukan hasil (misal: unit Riset mematahkan klaim kosong Copywriting; unit Keamanan/Coding menguji kelayakan blueprint App Builder; unit Audio & Video menyinkronkan durasi hingga hitungan detik)."
    );
    lines.push(
      "3. **Pass 3 — Verifikasi Mandiri & Pengujian Batas (Self-Critique & Grounding)**: Periksa ulang seluruh draf internal Anda: buang halusinasi, tandai hal yang butuh data real-time, perbaiki bug logika atau kode edge-case, dan pastikan tidak ada kontradiksi antarbagian."
    );
    lines.push(
      "4. **Pass 4 — Sintesis Terkonsolidasi**: Sajikan hasil akhir yang sudah lolos seluruh verifikasi di atas disertai ringkasan singkat *mengapa pendekatan terpilih lebih unggul dibanding alternatif yang ditolak*."
    );
  }

  lines.push("");
  lines.push(`## ${config.adversarialVerification ? "3" : "2"}. TUJUAN UTAMA PENGGUNA`);
  lines.push(goalText);
  lines.push("");
  lines.push(`## ${config.adversarialVerification ? "4" : "3"}. ARSITEKTUR ORKESTRASI`);
  lines.push(`- Pola Kerja: **${MODE_LABELS[config.mode]}**`);

  if (config.mode === "council") {
    lines.push(
      "- Mekanisme: Setiap Grandmaster AI membedah persoalan dari puncak kepakarannya masing-masing secara mendalam, saling menguji dan mematahkan asumsi lemah, lalu menyatukan seluruh hasil kerja tuntas ke dalam satu cetak biru master terpadu."
    );
  } else if (config.mode === "pipeline") {
    lines.push(
      "- Mekanisme: Jalankan setiap Grandmaster AI secara berurutan. Seluruh spesifikasi terperinci dari Grandmaster tahap N menjadi fondasi teknis resmi dan mengikat bagi Grandmaster tahap N+1."
    );
  } else {
    lines.push(
      "- Mekanisme: Padukan seluruh kapabilitas Grandmaster AI secara simultan ke dalam satu dokumen produksi komprehensif di mana setiap elemen digarap hingga tingkat siap rilis."
    );
  }

  lines.push("");
  lines.push(
    `## ${config.adversarialVerification ? "5" : "4"}. DAFTAR GRANDMASTER AI & RINCIAN TUGAS WAJIB (${activeUnits.length} UNIT AKTIF)`
  );

  if (activeUnits.length === 0) {
    lines.push(
      "- (Belum ada unit dipilih. Aktifkan minimal satu unit AI untuk menyusun instruksi tingkat Grandmaster.)"
    );
  } else {
    activeUnits.forEach((unit, idx) => {
      lines.push("");
      lines.push(`### Unit ${idx + 1}: ${unit.name} — ${unit.masterTitle}`);
      lines.push(`- **Ekosistem Referensi**: ${unit.ecosystem}`);
      lines.push(`- **Mandat Grandmaster**: ${unit.roleDirective}`);
      lines.push("- **Tugas Detail yang Wajib Dikerjakan Tuntas**:");
      unit.detailedTasks.forEach((task, tIdx) => {
        lines.push(`  ${idx + 1}.${tIdx + 1}. ${task}`);
      });
      lines.push(`- **Keluaran Wajib**: ${unit.deliverableSpec}`);
      lines.push(`- **Protokol Lintas Unit**: ${unit.handoffRule}`);
    });
  }

  lines.push("");
  lines.push(`## ${config.adversarialVerification ? "6" : "5"}. STANDAR KUALITAS, BAHASA & FORMAT`);
  lines.push(`- ${LANGUAGE_INSTRUCTIONS[config.language]}`);
  lines.push(`- ${TONE_INSTRUCTIONS[config.tone]}`);
  lines.push(`- ${FORMAT_INSTRUCTIONS[config.format]}`);

  if (config.constraints.trim()) {
    lines.push(`- **Instruksi Tambahan Khusus**: ${config.constraints.trim()}`);
  }

  lines.push("");
  lines.push(`## ${config.adversarialVerification ? "7" : "6"}. STRUKTUR KELUARAN FINAL WAJIB`);
  lines.push(
    "Pastikan jawaban akhir Anda memuat seluruh bagian berikut secara lengkap tanpa satu pun sub-tugas yang dilewati:"
  );
  lines.push(
    "1. **Ringkasan Eksekutif, Asumsi Kerja & Keputusan Alternatif** (keputusan inti, mengapa jalur terpilih menang, dan batasan asumsi)"
  );
  activeUnits.forEach((unit, idx) => {
    lines.push(
      `${idx + 2}. **Hasil Kerja Tuntas — ${unit.masterTitle}** (memenuhi seluruh sub-tugas ${idx + 1}.1 s.d. ${idx + 1}.${unit.detailedTasks.length} dan keluaran wajib)`
    );
  });
  if (config.adversarialVerification) {
    lines.push(
      `${activeUnits.length + 2}. **Log Debat Adversarial & Verifikasi Silang** (celah yang ditemukan antar-unit dan bagaimana revisi final memperbaikinya)`
    );
    lines.push(
      `${activeUnits.length + 3}. **Rencana Eksekusi Puncak Hari Ini** (urutan tindakan konkret pertama yang langsung dapat dijalankan)`
    );
  } else {
    lines.push(
      `${activeUnits.length + 2}. **Rencana Eksekusi Puncak Hari Ini** (urutan tindakan konkret pertama yang langsung dapat dijalankan)`
    );
  }

  return lines.join("\n");
}

export function getModeLabel(mode: OrchestrationMode): string {
  return MODE_LABELS[mode];
}
