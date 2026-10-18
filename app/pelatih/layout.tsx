import React from "react";

export default function RoleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col min-h-dvh w-full bg-white" suppressHydrationWarning>
      {children}
    </div>
  );
}
