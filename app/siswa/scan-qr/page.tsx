"use client";

import { useState } from "react";
import { FaceCheckinView } from "./_components/face-checkin-view";
import { QrScannerView } from "./_components/qr-scanner-view";

export default function StudentScanPresensiPage() {
  const [mode, setMode] = useState<"face" | "qr">("face");

  if (mode === "qr") {
    return <QrScannerView onSwitchToFace={() => setMode("face")} />;
  }

  return <FaceCheckinView onSwitchToQr={() => setMode("qr")} />;
}
