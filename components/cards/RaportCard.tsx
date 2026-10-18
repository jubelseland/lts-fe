import React from "react";

export interface ReportItem {
  materi: string;
  bobot: number;
  nilai: number;
}

export interface ReportStats {
  rataRata: string;
  totalBobot: number;
  totalAkumulasi: number;
}

interface RaportCardProps {
  categoryTitle: string;
  stats: ReportStats;
  data: ReportItem[];
}

export function RaportCard({ categoryTitle, stats, data }: RaportCardProps) {
  return (
    <div className="bg-white border border-slate-100 rounded-[24px] p-5 shadow-sm animate-in fade-in duration-200">
      {/* Header Judul Tabel */}
      <div className="flex items-center justify-between pb-3.5 mb-3 border-b border-slate-100">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-slate-800 capitalize">
            {categoryTitle}
          </h3>
          <span className="text-[11px] text-slate-400 font-normal">
            Skala penilaian standar akademi (0 - 10)
          </span>
        </div>
        <div className="text-right">
          <span className="text-[10px] font-medium text-slate-400 block">Rata-rata Kategori</span>
          <span className="text-base font-bold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-lg border border-emerald-100 inline-block mt-0.5 font-mono">
            {stats.rataRata}
          </span>
        </div>
      </div>

      {/* Tabel Kolom Header */}
      <div className="grid grid-cols-12 gap-1 px-2 py-2.5 bg-slate-50 rounded-xl text-[11px] font-semibold text-slate-500 mb-2 text-center uppercase tracking-wider">
        <div className="col-span-6 text-left pl-2">Materi Penilaian</div>
        <div className="col-span-2">Bobot</div>
        <div className="col-span-2">Nilai</div>
        <div className="col-span-2">Akum.</div>
      </div>

      {/* Daftar Baris Nilai */}
      <div className="divide-y divide-slate-50">
        {data.map((item, idx) => {
          const akumulasi = item.bobot * item.nilai;
          const badgeColor =
            item.nilai >= 9
              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
              : item.nilai === 8
                ? "bg-sky-50 text-sky-700 border-sky-200"
                : "bg-orange-50 text-orange-700 border-orange-200";

          return (
            <div
              key={idx}
              className="grid grid-cols-12 gap-1 px-2 py-3 items-center hover:bg-slate-50/60 rounded-xl transition-colors text-xs"
            >
              <div className="col-span-6 font-semibold text-slate-700 pr-1 pl-2 leading-tight">
                {item.materi}
              </div>
              <div className="col-span-2 text-center font-medium text-slate-500 font-mono">
                {item.bobot}
              </div>
              <div className="col-span-2 text-center flex justify-center">
                <span className={`px-2 py-0.5 rounded-lg font-bold text-xs border ${badgeColor} font-mono`}>
                  {item.nilai}
                </span>
              </div>
              <div className="col-span-2 text-center font-bold text-slate-700 font-mono">
                {akumulasi}
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer Kesimpulan Tabel */}
      <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between px-2">
        <div>
          <span className="text-xs font-bold text-slate-800 block">Total Akumulasi Nilai:</span>
          <span className="text-[11px] text-slate-400 font-normal">
            Dari {data.length} indikator penilaian
          </span>
        </div>
        <div className="flex items-center space-x-3">
          <div className="text-right">
            <span className="text-[10px] text-slate-400 block font-medium">Total Bobot</span>
            <span className="font-bold text-slate-700 text-sm font-mono">{stats.totalBobot}</span>
          </div>
          <div className="h-6 w-px bg-slate-100" />
          <div className="text-right">
            <span className="text-[10px] text-slate-400 block font-medium">Total Akumulasi</span>
            <span className="font-bold text-sky-600 text-sm font-mono">{stats.totalAkumulasi}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
