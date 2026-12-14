import { useEffect, useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";
import {
  AI_UNITS,
  MasterTemplate,
  OrchestrationMode,
  OutputFormat,
  OutputLanguage,
  PRESET_TEMPLATES,
  SavedPromptItem,
  ToneStyle,
} from "./data/aiUnits";
import { compileMasterPrompt } from "./utils/promptCompiler";
import { PromptPreviewPanel } from "./components/PromptPreviewPanel";
import { TemplateLibrary } from "./components/TemplateLibrary";
import { SavedPromptsView } from "./components/SavedPromptsView";

type ActivePage = "builder" | "templates" | "saved";

const STORAGE_KEY = "sintesisai_saved_prompts_v1";

const DEFAULT_TEMPLATE = PRESET_TEMPLATES[0];

export default function App() {
  const [activePage, setActivePage] = useState<ActivePage>("builder");

  // Builder state initialized with the 8-in-1 Universal Master Prompt
  const [goal, setGoal] = useState<string>(DEFAULT_TEMPLATE.goal);
  const [selectedUnits, setSelectedUnits] = useState<string[]>(DEFAULT_TEMPLATE.unitIds);
  const [mode, setMode] = useState<OrchestrationMode>(DEFAULT_TEMPLATE.mode);
  const [language, setLanguage] = useState<OutputLanguage>(DEFAULT_TEMPLATE.language);
  const [tone, setTone] = useState<ToneStyle>(DEFAULT_TEMPLATE.tone);
  const [format, setFormat] = useState<OutputFormat>(DEFAULT_TEMPLATE.format);
  const [constraints, setConstraints] = useState<string>(DEFAULT_TEMPLATE.constraints);
  const [adversarialVerification, setAdversarialVerification] = useState<boolean>(true);

  // AI Optimization state
  const [aiOptimizedPrompt, setAiOptimizedPrompt] = useState<string | null>(null);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [optimizeError, setOptimizeError] = useState<string | null>(null);

  // Header copy button state
  const [headerCopied, setHeaderCopied] = useState(false);

  // LocalStorage saved prompts
  const [savedPrompts, setSavedPrompts] = useState<SavedPromptItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedPrompts));
    } catch {
      // Ignore storage quota issues
    }
  }, [savedPrompts]);

  const compiledPrompt = useMemo(
    () =>
      compileMasterPrompt({
        goal,
        unitIds: selectedUnits,
        mode,
        language,
        tone,
        format,
        constraints,
        adversarialVerification,
      }),
    [goal, selectedUnits, mode, language, tone, format, constraints, adversarialVerification]
  );

  // Clear stale AI-optimized version when user modifies builder inputs
  function invalidateOptimized() {
    if (aiOptimizedPrompt !== null) {
      setAiOptimizedPrompt(null);
    }
    if (optimizeError !== null) {
      setOptimizeError(null);
    }
  }

  function toggleUnit(unitId: string) {
    invalidateOptimized();
    setSelectedUnits((prev) =>
      prev.includes(unitId) ? prev.filter((id) => id !== unitId) : [...prev, unitId]
    );
  }

  function selectAllUnits() {
    invalidateOptimized();
    setSelectedUnits(AI_UNITS.map((u) => u.id));
  }

  function selectCoreUnits() {
    invalidateOptimized();
    setSelectedUnits(["reasoning", "research", "app_builder", "coding", "critic"]);
  }

  function resetToDefault() {
    invalidateOptimized();
    setGoal(DEFAULT_TEMPLATE.goal);
    setSelectedUnits(DEFAULT_TEMPLATE.unitIds);
    setMode(DEFAULT_TEMPLATE.mode);
    setLanguage(DEFAULT_TEMPLATE.language);
    setTone(DEFAULT_TEMPLATE.tone);
    setFormat(DEFAULT_TEMPLATE.format);
    setConstraints(DEFAULT_TEMPLATE.constraints);
    setAdversarialVerification(true);
  }

  async function handleOptimizeWithAi() {
    setIsOptimizing(true);
    setOptimizeError(null);

    const activeUnitNames = AI_UNITS.filter((u) => selectedUnits.includes(u.id)).map(
      (u) => `${u.name} — ${u.masterTitle} (${u.ecosystem})`
    );

    try {
      const res = await fetch("/api/optimize-prompt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          goal,
          basePrompt: compiledPrompt,
          roles: activeUnitNames,
          mode,
          outputLanguage:
            language === "id"
              ? "Bahasa Indonesia"
              : language === "en"
              ? "English"
              : "Bahasa Indonesia (dengan sub-prompt visual/video/musik dalam Bahasa Inggris teknis)",
          tone,
          outputFormat: format,
          adversarialVerification,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menyempurnakan prompt.");
      }

      setAiOptimizedPrompt(data.optimizedPrompt);
    } catch (err) {
      setOptimizeError(
        err instanceof Error ? err.message : "Terjadi kesalahan saat menghubungi layanan AI."
      );
    } finally {
      setIsOptimizing(false);
    }
  }

  function handleApplyTemplate(tpl: MasterTemplate) {
    invalidateOptimized();
    setGoal(tpl.goal);
    setSelectedUnits(tpl.unitIds);
    setMode(tpl.mode);
    setLanguage(tpl.language);
    setTone(tpl.tone);
    setFormat(tpl.format);
    setConstraints(tpl.constraints);
    setActivePage("builder");
  }

  function handleSavePrompt(textToSave: string, isAiOptimized: boolean) {
    const cleanGoal = goal.trim() || "Master Prompt Multi-AI";
    const shortTitle =
      cleanGoal.length > 68 ? `${cleanGoal.slice(0, 68).trim()}...` : cleanGoal;

    const newItem: SavedPromptItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: shortTitle,
      goal: cleanGoal,
      mode,
      unitIds: [...selectedUnits],
      promptText: textToSave,
      createdAt: new Date().toISOString(),
      isAiOptimized,
    };

    setSavedPrompts((prev) => [newItem, ...prev]);
  }

  function handleLoadSavedItem(item: SavedPromptItem) {
    setGoal(item.goal);
    setSelectedUnits(item.unitIds);
    setMode(item.mode);
    setAiOptimizedPrompt(item.isAiOptimized ? item.promptText : null);
    setOptimizeError(null);
    setActivePage("builder");
  }

  function handleDeleteSavedItem(id: string) {
    setSavedPrompts((prev) => prev.filter((item) => item.id !== id));
  }

  async function handleHeaderCopy() {
    const text = aiOptimizedPrompt ?? compiledPrompt;
    try {
      await navigator.clipboard.writeText(text);
      setHeaderCopied(true);
      window.setTimeout(() => setHeaderCopied(false), 2000);
    } catch {
      // ignore clipboard restriction
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element Brand Zone */}
          <button
            type="button"
            onClick={() => setActivePage("builder")}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            SintesisAI
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            aria-label="Navigasi Utama"
            className="flex items-center gap-6 text-sm font-medium overflow-x-auto"
          >
            <button
              type="button"
              onClick={() => setActivePage("builder")}
              className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activePage === "builder"
                  ? "border-blue-700 text-slate-900 font-semibold"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              Perakit Prompt
            </button>
            <button
              type="button"
              onClick={() => setActivePage("templates")}
              className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activePage === "templates"
                  ? "border-blue-700 text-slate-900 font-semibold"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              Koleksi Template
            </button>
            <button
              type="button"
              onClick={() => setActivePage("saved")}
              className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activePage === "saved"
                  ? "border-blue-700 text-slate-900 font-semibold"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              Tersimpan ({savedPrompts.length})
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="hidden sm:flex items-center shrink-0">
            <button
              type="button"
              onClick={handleHeaderCopy}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-slate-900 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {headerCopied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Master Prompt Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin Master Prompt</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-8 py-8">
        {activePage === "builder" && (
          <div className="space-y-6">
            {/* Compact Hero & Workspace Toolbar */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-2">
              <div className="max-w-2xl">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
                  Satu Master Prompt untuk Menggabungkan Semua AI
                </h1>
                <p className="text-sm sm:text-base text-slate-600 mt-1.5 leading-relaxed">
                  Padukan 9 spesialis AI berstandar Grandmaster (di atas Senior)—penalaran, riset, pembangun aplikasi (Antigravity, Lovable, Bolt), pemrograman, visual, video, audio, copywriting, dan audit kritis—untuk mengerjakan seluruh tugas secara detail dalam satu instruksi terpadu.
                </p>
              </div>

              {/* Workspace Quick Controls */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={selectAllUnits}
                  className="px-3.5 py-2 min-h-[40px] text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Gabung Semua 9 AI
                </button>
                <button
                  type="button"
                  onClick={selectCoreUnits}
                  className="px-3.5 py-2 min-h-[40px] text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Inti Produk &amp; Kode
                </button>
                <button
                  type="button"
                  onClick={resetToDefault}
                  className="px-3.5 py-2 min-h-[40px] text-xs font-medium text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Reset
                </button>
              </div>
            </div>

            {/* 2-Column Workspace Split */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Left Column: Builder Form */}
              <section
                aria-label="Konfigurasi Gabungan AI"
                className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-6"
              >
                {/* 01. Goal */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <label
                      htmlFor="project-goal"
                      className="text-sm font-semibold text-slate-900"
                    >
                      01. Tujuan atau Proyek Utama
                    </label>
                    {goal.trim().length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          invalidateOptimized();
                          setGoal("");
                        }}
                        className="text-xs text-slate-500 hover:text-slate-900 underline-offset-2 hover:underline cursor-pointer"
                      >
                        Kosongkan
                      </button>
                    )}
                  </div>
                  <textarea
                    id="project-goal"
                    rows={3}
                    value={goal}
                    onChange={(e) => {
                      invalidateOptimized();
                      setGoal(e.target.value);
                    }}
                    placeholder="Contoh: Bangun strategi peluncuran, arsitektur aplikasi, aset visual, video iklan 30 detik, dan naskah pemasaran untuk bisnis kopi spesialti..."
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 leading-relaxed"
                  />
                </div>

                {/* 02. AI Units Selection */}
                <div className="pt-6 border-t border-slate-100">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h2 className="text-sm font-semibold text-slate-900">
                      02. Pilih Unit AI yang Digabung
                    </h2>
                    <span className="text-xs text-slate-500 font-mono tabular-nums">
                      {selectedUnits.length}/{AI_UNITS.length} Aktif
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {AI_UNITS.map((unit) => {
                      const active = selectedUnits.includes(unit.id);
                      return (
                        <button
                          key={unit.id}
                          type="button"
                          onClick={() => toggleUnit(unit.id)}
                          aria-pressed={active}
                          className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer flex flex-col justify-between gap-1.5 ${
                            active
                              ? "bg-blue-50/60 border-blue-600"
                              : "bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <span className="text-sm font-semibold text-slate-900 leading-snug block">
                                {unit.name}
                              </span>
                              <span className="text-[11px] font-medium text-blue-700 leading-snug block truncate">
                                {unit.masterTitle}
                              </span>
                            </div>
                            <span
                              className={`w-4 h-4 rounded flex items-center justify-center shrink-0 mt-0.5 border ${
                                active
                                  ? "bg-blue-700 border-blue-700 text-white"
                                  : "bg-white border-slate-300"
                              }`}
                            >
                              {active && <Check className="w-3 h-3" />}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            {unit.shortDesc}
                          </p>
                          <span className="text-[11px] text-slate-500 font-mono truncate tabular-nums">
                            {unit.detailedTasks.length} Tugas Detail · {unit.ecosystem}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 03. Orchestration Mode */}
                <div className="pt-6 border-t border-slate-100">
                  <h2 className="text-sm font-semibold text-slate-900 mb-3">
                    03. Pola Orkestrasi Kerja
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(
                      [
                        {
                          id: "council",
                          title: "Dewan Grandmaster",
                          desc: "Semua Master AI membedah & saling menguji",
                        },
                        {
                          id: "pipeline",
                          title: "Pipa Berantai",
                          desc: "Hasil Master tahap sebelumnya jadi fondasi berikutnya",
                        },
                        {
                          id: "unified",
                          title: "Satu Sintesis",
                          desc: "Langsung gabung menjadi satu cetak biru puncak",
                        },
                      ] as const
                    ).map((opt) => {
                      const active = mode === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            invalidateOptimized();
                            setMode(opt.id);
                          }}
                          aria-pressed={active}
                          className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                            active
                              ? "bg-slate-900 border-slate-900 text-white"
                              : "bg-white border-slate-200 text-slate-900 hover:border-slate-300"
                          }`}
                        >
                          <div className="text-xs font-semibold whitespace-nowrap">
                            {opt.title}
                          </div>
                          <div
                            className={`text-[11px] mt-1 leading-snug ${
                              active ? "text-slate-300" : "text-slate-500"
                            }`}
                          >
                            {opt.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Multi-Pass Adversarial Verification Toggle */}
                  <button
                    type="button"
                    onClick={() => {
                      invalidateOptimized();
                      setAdversarialVerification((prev) => !prev);
                    }}
                    aria-pressed={adversarialVerification}
                    className={`mt-3 w-full text-left p-3.5 rounded-lg border transition-colors cursor-pointer flex items-start justify-between gap-4 ${
                      adversarialVerification
                        ? "bg-blue-50/60 border-blue-600"
                        : "bg-white border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold text-slate-900">
                        Protokol Puncak: Multi-Pass Debat Adversarial &amp; Verifikasi Mandiri
                      </div>
                      <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                        Wajibkan 4 tahap penalaran mendalam (Eksplorasi Multi-Cabang, Debat Lintas Unit, Uji Mandiri, dan Sintesis Final) untuk membuka kapasitas berpikir tertinggi AI.
                      </p>
                    </div>
                    <span
                      className={`w-4 h-4 rounded flex items-center justify-center shrink-0 mt-0.5 border ${
                        adversarialVerification
                          ? "bg-blue-700 border-blue-700 text-white"
                          : "bg-white border-slate-300"
                      }`}
                    >
                      {adversarialVerification && <Check className="w-3 h-3" />}
                    </span>
                  </button>
                </div>

                {/* 04. Language, Tone, Format */}
                <div className="pt-6 border-t border-slate-100">
                  <h2 className="text-sm font-semibold text-slate-900 mb-3">
                    04. Bahasa, Nada &amp; Format Keluaran
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label
                        htmlFor="output-language"
                        className="block text-xs font-medium text-slate-600 mb-1"
                      >
                        Bahasa Hasil
                      </label>
                      <select
                        id="output-language"
                        value={language}
                        onChange={(e) => {
                          invalidateOptimized();
                          setLanguage(e.target.value as OutputLanguage);
                        }}
                        className="w-full px-3 py-2 min-h-[40px] text-xs font-medium bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        <option value="bilingual">ID + EN (Visual/Video)</option>
                        <option value="id">Bahasa Indonesia</option>
                        <option value="en">English</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="tone-style"
                        className="block text-xs font-medium text-slate-600 mb-1"
                      >
                        Gaya Penyampaian
                      </label>
                      <select
                        id="tone-style"
                        value={tone}
                        onChange={(e) => {
                          invalidateOptimized();
                          setTone(e.target.value as ToneStyle);
                        }}
                        className="w-full px-3 py-2 min-h-[40px] text-xs font-medium bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        <option value="executive">Eksekutif &amp; Tegas</option>
                        <option value="creative">Kreatif &amp; Detail</option>
                        <option value="technical">Teknis &amp; Terstruktur</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="output-format"
                        className="block text-xs font-medium text-slate-600 mb-1"
                      >
                        Format Output
                      </label>
                      <select
                        id="output-format"
                        value={format}
                        onChange={(e) => {
                          invalidateOptimized();
                          setFormat(e.target.value as OutputFormat);
                        }}
                        className="w-full px-3 py-2 min-h-[40px] text-xs font-medium bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        <option value="markdown">Markdown Terstruktur</option>
                        <option value="actionable">Playbook Langkah Aksi</option>
                        <option value="json">Skema JSON</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* 05. Constraints */}
                <div className="pt-6 border-t border-slate-100">
                  <label
                    htmlFor="custom-constraints"
                    className="block text-sm font-semibold text-slate-900 mb-1.5"
                  >
                    05. Batasan atau Instruksi Tambahan (Opsional)
                  </label>
                  <input
                    id="custom-constraints"
                    type="text"
                    value={constraints}
                    onChange={(e) => {
                      invalidateOptimized();
                      setConstraints(e.target.value);
                    }}
                    placeholder="Contoh: Fokus pada anggaran hemat, hindari istilah teknis rumit, sertakan prompt rasio 9:16..."
                    className="w-full px-3.5 py-2.5 min-h-[40px] text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                  />
                </div>
              </section>

              {/* Right Column: Live Compiled Prompt + AI Optimizer + Test Runner */}
              <div className="lg:col-span-6 flex flex-col">
                <PromptPreviewPanel
                  compiledPrompt={compiledPrompt}
                  aiOptimizedPrompt={aiOptimizedPrompt}
                  activeUnitCount={selectedUnits.length}
                  isOptimizing={isOptimizing}
                  optimizeError={optimizeError}
                  onOptimizeWithAi={handleOptimizeWithAi}
                  onResetOptimized={() => setAiOptimizedPrompt(null)}
                  onSavePrompt={handleSavePrompt}
                  onCopySuccess={() => {
                    setHeaderCopied(true);
                    window.setTimeout(() => setHeaderCopied(false), 2000);
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {activePage === "templates" && (
          <TemplateLibrary onApplyTemplate={handleApplyTemplate} />
        )}

        {activePage === "saved" && (
          <SavedPromptsView
            items={savedPrompts}
            onLoadItem={handleLoadSavedItem}
            onDeleteItem={handleDeleteSavedItem}
            onGoToBuilder={() => setActivePage("builder")}
          />
        )}
      </main>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>SintesisAI — Studio Orkestrator Prompt Multi-AI</span>
          <span>
            Prompt kompatibel dengan ChatGPT, Claude, Gemini, Antigravity, Bolt, Lovable, Midjourney, Veo, dan ElevenLabs
          </span>
        </div>
      </footer>
    </div>
  );
}
