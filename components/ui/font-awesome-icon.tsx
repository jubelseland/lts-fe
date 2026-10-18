import { cn } from "@/lib/utils";

export function FontAwesomeIcon({
  icon,
  className,
}: {
  icon: string;
  className?: string;
}) {
  return <i className={cn("not-italic", icon.trim(), className)} aria-hidden />;
}
