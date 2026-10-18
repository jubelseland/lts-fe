"use client";

import { ProductImage } from "@/components/features/merchandise/product-image";
import { cn } from "@/lib/utils";

type Photo = {
  path?: string | string[] | null;
  alt: string;
};

function stackPoses(count: number) {
  if (count === 2) {
    return [
      { rotate: -16, x: -10, y: 7 },
      { rotate: 13, x: 9, y: 2 },
    ];
  }

  return [
    { rotate: -18, x: -12, y: 8 },
    { rotate: 16, x: 13, y: 6 },
    { rotate: 4, x: 1, y: 0 },
  ];
}

export function OrderPhotoStack({ photos }: { photos: Photo[] }) {
  const visible = photos.slice(0, 3);
  const extra = Math.max(0, photos.length - visible.length);

  if (visible.length <= 1) {
    const photo = visible[0];
    return (
      <div className="relative h-[72px] w-[72px] shrink-0 overflow-hidden rounded-[16px] border border-slate-100 bg-[#f3f1ff]">
        <ProductImage
          path={photo?.path}
          alt={photo?.alt ?? ""}
          labeled
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  const poses = stackPoses(visible.length);

  return (
    <div className="relative h-[76px] w-[88px] shrink-0">
      {visible.map((photo, index) => {
        const pose = poses[index] ?? poses[poses.length - 1];
        return (
          <div
            key={`${index}-${photo.alt}`}
            className={cn(
              "merch-order-stack-card absolute left-1/2 top-1/2 h-[58px] w-[58px] overflow-hidden rounded-[14px] border-[2.5px] border-white bg-[#f3f1ff]",
              "shadow-[0_10px_20px_rgba(15,23,42,0.16)]",
            )}
            style={{
              zIndex: index + 1,
              ["--stack-rot" as string]: `${pose.rotate}deg`,
              ["--stack-x" as string]: `${pose.x}px`,
              ["--stack-y" as string]: `${pose.y}px`,
              animationDelay: `${index * 220}ms`,
            }}
          >
            <ProductImage path={photo.path} alt={photo.alt} className="h-full w-full object-cover" />
          </div>
        );
      })}
      {extra > 0 ? (
        <span className="absolute -bottom-0.5 -right-0.5 z-20 min-w-[22px] rounded-full bg-[#0f172a] px-1.5 py-0.5 text-center text-[10px] font-black leading-none text-white">
          +{extra}
        </span>
      ) : null}
    </div>
  );
}
