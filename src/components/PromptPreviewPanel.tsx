import { useState } from "react";
import {
  Check,
  Copy,
  Download,
  Play,
  RotateCcw,
  Save,
  Wand2,
  AlertCircle,
  Loader2,
} from "lucide-react";

interface PromptPreviewPanelProps {
  compiledPrompt: string;
  aiOptimizedPrompt: string | null;
  activeUnitCount: number;
  isOptimizing: boolean;
  optimizeError: string | null;
  onOptimizeWithAi: () => void;
  onResetOptimized: () => void;
  onSavePrompt: (textToSave: string, isAiOptimized: boolean) => void;
  onCopySuccess: () => void;
}

export function PromptPreviewPanel({
  compiledPrompt,
  aiOptimizedPrompt,
  activeUnitCount,
  isOptimizing,
  optimizeError,
  onOptimizeWithAi,
  onResetOptimized,
  onSavePrompt,
  onCopySuccess,
}: PromptPreviewPanelProps) {
  const [copied, setCopied] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [viewTab, setViewTab] = useState<"prompt" | "test">("prompt");

  const [sampleInput, setSampleInput] = useState("");
  const [isTesting, setIsTesting] = useState(false);
  const [testOutput, setTestOutput] = useState<string | null>(null);
  const [testError, setTestError] = useState<string | null>(null);

  const displayedPrompt = aiOptimizedPrompt ?? compiledPrompt;
  const charCount = displayedPrompt.length;
  const approxTokens = Math.max(1, Math.round(charCount / 4));

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(displayedPrompt);
      setCopied(true);
      onCopySuccess();
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback copy method if clipboard API is restricted
      const textarea = document.createElement("textarea");
      textarea.value = displayedPrompt;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      onCopySuccess();
      window.setTimeout(() => setCopied(false), 2000);
    }
  }

  function handleDownload() {
    const blob = new Blob([displayedPrompt], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "master-prompt-multi-ai.md";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function handleSave() {
    onSavePrompt(displayedPrompt, aiOptimizedPrompt !== null);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  }

  async function handleRunTest() {
    setIsTesting(true);
    setTestError(null);
    setViewTab("test");

    try {
      const res = await fetch("/api/test-prompt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: displayedPrompt,
          sampleInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menjalankan uji coba prompt.");
      }
      setTestOutput(data.output);
    } catch (err) {
      setTestError(err instanceof Error ? err.message : "Terjadi kesalahan saat menguji prompt.");
    } finally {
      setIsTesting(false);
    }
  }

  return (
    <section
      aria-label="Hasil Master Prompt"
      className="bg-white border border-slate-200 rounded-xl flex flex-col h-full"
    >
      {/* Top Toolbar */}
      <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Master Prompt Siap Pakai
          </h2>
          <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-500 font-mono tabular-nums">
            <span>{activeUnitCount} Unit AI</span>
            <span aria-hidden="true">·</span>
            <span>{charCount.toLocaleString("id-ID")} Karakter</span>
            <span aria-hidden="true">·</span>
            <span>~{approxTokens.toLocaleString("id-ID")} Token</span>
            {aiOptimizedPrompt !== null && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-blue-700 font-medium font-sans">
                  Disempurnakan AI
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setViewTab("prompt")}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewTab === "prompt"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Teks Prompt
          </button>
          <button
            type="button"
            onClick={() => setViewTab("test")}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewTab === "test"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Uji Hasil
          </button>
        </div>
      </div>

      {/* Action Strip */}
      <div className="px-6 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOptimizeWithAi}
            disabled={isOptimizing || activeUnitCount === 0}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isOptimizing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Wand2 className="w-3.5 h-3.5" />
            )}
            <span>{isOptimizing ? "Menyempurnakan..." : "Sempurnakan dengan AI"}</span>
          </button>

          {aiOptimizedPrompt !== null && (
            <button
              type="button"
              onClick={onResetOptimized}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Kembali ke Draf Rakit</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {savedNotice ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-700">Tersimpan</span>
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" />
                <span>Simpan</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh .md</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-xs font-semibold text-slate-900 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-700">Tersalin</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Salin Prompt</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Error Alert if Optimize fails */}
      {optimizeError && (
        <div
          role="alert"
          className="mx-6 mt-4 p-3.5 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-800"
        >
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <span>{optimizeError}</span>
        </div>
      )}

      {/* Main Content Area */}
      {viewTab === "prompt" ? (
        <div className="p-6 flex-1 flex flex-col">
          <div className="flex-1 bg-slate-950 text-slate-100 rounded-lg p-5 overflow-auto max-h-[640px] border border-slate-800">
            <pre className="font-mono text-[13px] leading-relaxed whitespace-pre-wrap break-words tracking-wide">
              {displayedPrompt}
            </pre>
          </div>
          <p className="mt-3 text-xs text-slate-500 leading-relaxed">
            Cara pakai: Salin seluruh prompt di atas, lalu tempel langsung ke ChatGPT, Claude, Gemini, atau ruang obrolan AI pilihan Anda. Setiap unit akan menghasilkan bagian analisis maupun sub-prompt siap tempel untuk mesin gambar, video, dan audio.
          </p>
        </div>
      ) : (
        <div className="p-6 flex-1 flex flex-col gap-4">
          <div>
            <label
              htmlFor="sample-input"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Konteks Tambahan untuk Uji Coba (Opsional)
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                id="sample-input"
                type="text"
                value={sampleInput}
                onChange={(e) => setSampleInput(e.target.value)}
                placeholder="Contoh: Fokuskan pada target pasar UMKM kuliner di Indonesia..."
                className="flex-1 px-3.5 py-2 min-h-[40px] text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
              <button
                type="button"
                onClick={handleRunTest}
                disabled={isTesting}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isTesting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                <span>{isTesting ? "Menjalankan..." : "Uji Jalankan Prompt"}</span>
              </button>
            </div>
          </div>

          {testError && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-800"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{testError}</span>
            </div>
          )}

          <div className="flex-1 border border-slate-200 rounded-lg bg-slate-50 p-5 overflow-auto max-h-[540px]">
            {isTesting ? (
              <div className="space-y-3 py-4">
                <div className="h-4 bg-slate-200 rounded w-1/3 animate-pulse" />
                <div className="h-3.5 bg-slate-200 rounded w-full animate-pulse" />
                <div className="h-3.5 bg-slate-200 rounded w-5/6 animate-pulse" />
                <div className="h-3.5 bg-slate-200 rounded w-4/6 animate-pulse" />
              </div>
            ) : testOutput ? (
              <div className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                {testOutput}
              </div>
            ) : (
              <div className="h-full min-h-[240px] flex flex-col items-center justify-center text-center px-4">
                <p className="text-sm font-medium text-slate-700">
                  Belum ada hasil uji coba
                </p>
                <p className="text-xs text-slate-500 mt-1 max-w-md">
                  Tekan tombol Uji Jalankan Prompt untuk melihat bagaimana AI mengeksekusi seluruh peran gabungan yang telah Anda rancang.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
