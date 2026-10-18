export type IzinStatus = "pending" | "disetujui" | "ditolak";
export type ViewScope = "siswa" | "pegawai";

export interface IzinRequest {
  id: string;
  name: string;
  ku: string;
  type: string;
  duration: string;
  reason: string;
  date: string;
  status: IzinStatus;
  documentUrl?: string | null;
  reviewNotes?: string | null;
  timestamp?: number;
}
