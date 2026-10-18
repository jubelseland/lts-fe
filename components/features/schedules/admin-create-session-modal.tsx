"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { X, Calendar, Clock, MapPin, Users, BookOpen, PlusCircle } from "lucide-react";
import { employeeService } from "@/lib/api/employee/employee.service";

interface AdminCreateSessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  defaultDate?: string;
}

export function AdminCreateSessionModal({
  isOpen,
  onClose,
  onSuccess,
  defaultDate,
}: AdminCreateSessionModalProps) {
  const todayIso = new Date().toISOString().split("T")[0];
  const [date, setDate] = useState(defaultDate || todayIso);
  const [startTime, setStartTime] = useState("15:30");
  const [endTime, setEndTime] = useState("17:30");
  const [ku, setKu] = useState("KU-15");
  const [location, setLocation] = useState("Lapangan Utama Liga TopSkor");
  const [topic, setTopic] = useState("");
  const [notes, setNotes] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date) {
      toast.error("Pilih tanggal latihan terlebih dahulu");
      return;
    }
    if (!startTime || !endTime) {
      toast.error("Waktu mulai dan selesai wajib diisi");
      return;
    }

    setIsLoading(true);
    try {
      await employeeService.createSession({
        title: topic || `Latihan Reguler ${ku}`,
        date,
        start_time: startTime,
        end_time: endTime,
        location,
        topic: topic || "Latihan Reguler",
        notes: notes || topic || "Latihan Taktikal & Fisik Reguler",
      });
      toast.success("Jadwal sesi latihan berhasil dibuat!");
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error("Gagal membuat jadwal", {
        description: err?.message || "Terjadi kesalahan saat menyimpan sesi",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200 select-none">
      <div className="relative w-full max-w-md my-auto bg-white rounded-3xl p-5 shadow-2xl border border-slate-100 overflow-hidden animate-in zoom-in-95 duration-200 max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-full bg-sky-50 text-sky-600 flex items-center justify-center">
              <PlusCircle className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">Buat Jadwal Baru</h3>
              <p className="text-[10px] text-slate-400">Khusus Administrator & Official Akademi</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 transition-colors cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto space-y-3.5 py-3 text-xs">
          {/* Kelompok Usia */}
          <div>
            <label className="font-bold text-slate-700 block mb-1">Kelompok Usia (KU)</label>
            <div className="grid grid-cols-4 gap-1.5">
              {["KU-10", "KU-12", "KU-15", "KU-17"].map((item) => (
                <button
                  type="button"
                  key={item}
                  onClick={() => setKu(item)}
                  className={`py-2 text-center rounded-xl font-bold transition-all cursor-pointer border ${
                    ku === item
                      ? "bg-sky-600 text-white border-sky-600 shadow-2xs"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {/* Tanggal Latihan */}
          <div>
            <label className="font-bold text-slate-700 block mb-1">Tanggal Latihan</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Calendar className="w-3.5 h-3.5" />
              </div>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:bg-white focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          {/* Jam Mulai & Jam Selesai */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Jam Mulai</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Clock className="w-3.5 h-3.5" />
                </div>
                <input
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:bg-white focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Jam Selesai</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Clock className="w-3.5 h-3.5" />
                </div>
                <input
                  type="time"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:bg-white focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>
          </div>

          {/* Lokasi / Lapangan */}
          <div>
            <label className="font-bold text-slate-700 block mb-1">Lokasi / Lapangan</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <MapPin className="w-3.5 h-3.5" />
              </div>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Lapangan Utama Liga TopSkor"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#C91D2E]"
              />
            </div>
          </div>

          {/* Topik / Materi */}
          <div>
            <label className="font-bold text-slate-700 block mb-1">Topik & Materi Latihan</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <BookOpen className="w-3.5 h-3.5" />
              </div>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Taktikal Passing & Possession"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:bg-white focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          {/* Catatan Tambahan */}
          <div>
            <label className="font-bold text-slate-700 block mb-1">Catatan Tambahan (Opsional)</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Instruksi khusus atau perlengkapan yang perlu dibawa..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:bg-white focus:ring-2 focus:ring-sky-500 resize-none"
            />
          </div>

          {/* Buttons */}
          <div className="pt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-all cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 py-2.5 px-4 bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-xl transition-all shadow-md cursor-pointer disabled:opacity-60"
            >
              {isLoading ? "Menyimpan..." : "Buat Sesi"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
