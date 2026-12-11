import Image from "next/image";
import { Lock } from "lucide-react";
import styles from "./locked.module.css";

/** Maskot memegang stopwatch dengan lencana gembok: masa aktif habis. */
export function LockedMascot({ size, className = "" }: { size: number; className?: string }) {
  return (
    <div className={`relative shrink-0 ${className}`} style={{ width: size, height: size }}>
      <Image
        src="/images/maskot/waiting.webp"
        alt=""
        width={size}
        height={size}
        loading="eager"
        className={`${styles.mascot} size-full object-contain drop-shadow-lg`}
      />
      <span className="absolute bottom-1 right-0 flex size-9 items-center justify-center rounded-full border-[3px] border-white bg-brandred-600 text-white shadow-md">
        <Lock className="size-4" aria-hidden="true" />
      </span>
    </div>
  );
}
