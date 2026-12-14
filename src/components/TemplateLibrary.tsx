import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { MasterTemplate, PRESET_TEMPLATES } from "../data/aiUnits";
import { getModeLabel } from "../utils/promptCompiler";

interface TemplateLibraryProps {
  onApplyTemplate: (template: MasterTemplate) => void;
}

export function TemplateLibrary({ onApplyTemplate }: TemplateLibraryProps) {
  const [categoryFilter, setCategoryFilter] = useState<string>("Semua");

  const categories = ["Semua", "Universal", "Rekayasa", "Kreatif", "Analisis"];

  const filtered =
    categoryFilter === "Semua"
      ? PRESET_TEMPLATES
      : PRESET_TEMPLATES.filter((t) => t.category === categoryFilter);

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Koleksi Template Orkestrasi Siap Pakai
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Pilih kombinasi skenario gabungan AI yang sudah teruji, lalu sesuaikan dengan kebutuhan proyek Anda di perakit prompt.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                categoryFilter === cat
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filtered.map((tpl) => (
          <article
            key={tpl.id}
            className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5"
          >
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500 mb-2 font-mono tabular-nums">
                <span className="font-sans font-medium text-blue-700">{tpl.category}</span>
                <span aria-hidden="true">·</span>
                <span>{tpl.unitIds.length} Unit AI</span>
                <span aria-hidden="true">·</span>
                <span className="font-sans">{getModeLabel(tpl.mode).split(" (")[0]}</span>
              </div>

              <h3 className="text-lg font-semibold text-slate-900">
                {tpl.title}
              </h3>

              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                {tpl.summary}
              </p>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
              <span className="text-xs text-slate-500 truncate">
                {tpl.language === "bilingual"
                  ? "Bahasa ID + EN Visual"
                  : tpl.language === "id"
                  ? "Bahasa Indonesia"
                  : "English"}
              </span>

              <button
                type="button"
                onClick={() => onApplyTemplate(tpl)}
                className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-slate-900 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Gunakan Template</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
