import { redirect } from "next/navigation";

export default function RootPage() {
  // Langsung arahkan ke halaman Login di dalam folder auth
  redirect("/auth");
}
