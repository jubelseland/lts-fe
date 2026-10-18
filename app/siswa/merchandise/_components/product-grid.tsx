import { cn } from "@/lib/utils";
import { ProductCard } from "@/components/features/merchandise/product-card";
import type { MerchProduct } from "@/lib/data/merchandise";

export function ProductGrid({
  products,
  isFav,
  onToggleFav,
  onAdd,
  onOpen,
}: {
  products: MerchProduct[];
  isFav: (id: string) => boolean;
  onToggleFav: (id: string) => void;
  onAdd: (product: MerchProduct) => void;
  onOpen: (id: string) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-4 pb-6">
      {products.map((product, index) => (
        <div key={product.id} className={cn(index % 2 === 1 && "translate-y-3")}>
          <ProductCard
            product={product}
            isFav={isFav(product.id)}
            onToggleFav={() => onToggleFav(product.id)}
            onAdd={() => onAdd(product)}
            onClick={() => onOpen(product.id)}
            variant="compact"
          />
        </div>
      ))}
    </div>
  );
}

export function ProductGridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-4 pb-6">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className={cn(
            "rounded-[22px] bg-white border border-slate-100 overflow-hidden animate-pulse",
            index % 2 === 1 && "translate-y-3",
          )}
        >
          <div className="aspect-square bg-[#f3f1ff]" />
          <div className="px-3 pt-2.5 pb-3 space-y-2">
            <div className="h-3.5 w-3/4 rounded bg-slate-100" />
            <div className="h-3 w-1/2 rounded bg-slate-100" />
            <div className="h-8 rounded-full bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  );
}
