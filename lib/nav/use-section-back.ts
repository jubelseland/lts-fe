"use client";

import { usePathname, useRouter } from "next/navigation";
import { sectionBackHref } from "./section-back";

export function useSectionBack() {
  const router = useRouter();
  const pathname = usePathname();
  const href = sectionBackHref(pathname);

  return {
    href,
    goBack: () => router.push(href),
  };
}
