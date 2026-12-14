import { statusTone } from "../../csm/format";
import { cn } from "../../lib/utils";

const tones: Record<ReturnType<typeof statusTone>, string> = {
  success: "bg-emerald-50 text-emerald-800 border-emerald-200",
  warn: "bg-amber-50 text-amber-900 border-amber-200",
  danger: "bg-rose-50 text-rose-800 border-rose-200",
  muted: "bg-slate-100 text-slate-600 border-slate-200",
  default: "bg-sky-50 text-sky-900 border-sky-200",
};

export function StatusBadge({ status }: { status: string }) {
  if (!status) return <span className="text-muted-foreground">—</span>;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium",
        tones[statusTone(status)],
      )}
    >
      {status}
    </span>
  );
}
