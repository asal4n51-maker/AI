import { useState } from "react";
import { Check, Copy, Search, Trash2, ArrowUpRight } from "lucide-react";
import { SavedPromptItem } from "../data/aiUnits";
import { getModeLabel } from "../utils/promptCompiler";

interface SavedPromptsViewProps {
  items: SavedPromptItem[];
  onLoadItem: (item: SavedPromptItem) => void;
  onDeleteItem: (id: string) => void;
  onGoToBuilder: () => void;
}

export function SavedPromptsView({
  items,
  onLoadItem,
  onDeleteItem,
  onGoToBuilder,
}: SavedPromptsViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = items.filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.goal.toLowerCase().includes(q) ||
      item.promptText.toLowerCase().includes(q)
    );
  });

  async function handleCopy(item: SavedPromptItem) {
    try {
      await navigator.clipboard.writeText(item.promptText);
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Prompt Tersimpan
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Daftar Master Prompt gabungan AI yang Anda simpan di peramban ini.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari judul atau tujuan..."
            aria-label="Cari prompt tersimpan"
            className="w-full pl-9 pr-3.5 py-2 min-h-[40px] text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
          />
        </div>
      </div>

      {items.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <h3 className="text-base font-semibold text-slate-900">
            Belum ada prompt yang disimpan
          </h3>
          <p className="text-sm text-slate-600 mt-1.5 max-w-md mx-auto">
            Rakit gabungan AI Anda di tab Perakit Prompt lalu tekan tombol Simpan untuk menyimpannya di sini.
          </p>
          <button
            type="button"
            onClick={onGoToBuilder}
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 min-h-[40px] text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Buka Perakit Prompt</span>
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-sm text-slate-600">
            Tidak ada prompt tersimpan yang cocok dengan kata kunci &ldquo;{searchQuery}&rdquo;.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono tabular-nums mb-1.5">
                  <span>{item.unitIds.length} Unit AI</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-sans">{getModeLabel(item.mode).split(" (")[0]}</span>
                  <span aria-hidden="true">·</span>
                  <span>{new Date(item.createdAt).toLocaleDateString("id-ID")}</span>
                  {item.isAiOptimized && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-sans text-blue-700 font-medium">
                        Hasil Optimasi AI
                      </span>
                    </>
                  )}
                </div>

                <h3 className="text-base font-semibold text-slate-900 truncate">
                  {item.title}
                </h3>

                <p className="text-sm text-slate-600 mt-1 line-clamp-2">
                  {item.goal}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopy(item)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedId === item.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-700">Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Salin</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onLoadItem(item)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-white bg-slate-900 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Muat ke Editor</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteItem(item.id)}
                  aria-label={`Hapus ${item.title}`}
                  className="inline-flex items-center justify-center p-2 min-h-[40px] min-w-[40px] text-slate-500 hover:text-red-700 hover:bg-red-50 border border-slate-200 rounded-lg transition-colors shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
