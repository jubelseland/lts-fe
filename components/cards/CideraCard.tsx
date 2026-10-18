import React from "react";
import { Building2, MapPin, Phone, Stethoscope } from "lucide-react";

export interface HospitalRecord {
  id: string;
  name: string;
  type: "RS Olahraga" | "Fisioterapi" | "Klinik Umum";
  distance: string;
  address: string;
  phone: string;
  specialty: string;
}

interface HospitalCardProps {
  hospital: HospitalRecord;
  onContact: (hospital: HospitalRecord) => void;
}

export function HospitalCard({ hospital, onContact }: HospitalCardProps) {
  const getBadgeColor = (type: string) => {
    switch (type) {
      case "RS Olahraga":
        return "bg-blue-100 text-blue-700 border-blue-200";
      case "Fisioterapi":
        return "bg-emerald-100 text-emerald-700 border-emerald-200";
      default:
        return "bg-slate-100 text-slate-700 border-slate-200";
    }
  };

  return (
    <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm hover:shadow-md hover:border-blue-100 transition-all group">
      <div className="flex justify-between items-start mb-3">
        <div className="flex gap-3">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0 border border-blue-100/50">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm leading-tight mb-1 group-hover:text-blue-700 transition-colors">
              {hospital.name}
            </h3>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getBadgeColor(hospital.type)}`}>
              {hospital.type}
            </span>
          </div>
        </div>
        <div className="flex flex-col items-end">
          {hospital.distance ? (
            <span className="text-[11px] font-bold text-slate-500 bg-slate-50 px-2 py-1 rounded-lg">
              {hospital.distance}
            </span>
          ) : null}
        </div>
      </div>

      <div className="space-y-1.5 mb-4">
        {hospital.specialty ? (
          <div className="flex items-start gap-2 text-slate-500">
            <Stethoscope className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-400" />
            <span className="text-xs leading-snug font-medium">{hospital.specialty}</span>
          </div>
        ) : null}
        {hospital.address && hospital.address !== "-" ? (
          <div className="flex items-start gap-2 text-slate-500">
            <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-400" />
            <span className="text-xs leading-snug">{hospital.address}</span>
          </div>
        ) : null}
      </div>

      <button
        onClick={() => onContact(hospital)}
        className="w-full py-2.5 bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-700 text-xs font-bold rounded-xl border border-slate-200 hover:border-blue-200 transition-all flex items-center justify-center gap-2"
      >
        <Phone className="w-3.5 h-3.5" />
        Hubungi Faskes
      </button>
    </div>
  );
}
