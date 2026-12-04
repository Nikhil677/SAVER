import Link from "next/link";
import { Recycle } from "lucide-react";

export function SaverLogo({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/"
      className={`inline-flex items-center gap-2.5 group ${className}`}
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm transition-transform group-hover:scale-105">
        <Recycle className="h-5 w-5 stroke-[2.25]" />
      </span>
      <span className="flex flex-col leading-none">
        <span className="text-lg font-extrabold tracking-tight text-foreground">
          SAVER
        </span>
        <span className="text-[10px] font-medium uppercase tracking-wider text-primary">
          Surplus Reuse
        </span>
      </span>
    </Link>
  );
}
