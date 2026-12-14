export function SimpleBars({
  values,
  labels,
  formatValue,
  dual,
}: {
  values: number[];
  labels?: string[];
  formatValue?: (n: number) => string;
  dual?: { a: number[]; b: number[]; aLabel?: string; bLabel?: string };
}) {
  if (dual) {
    const max = Math.max(...dual.a, ...dual.b, 1);
    return (
      <div className="space-y-2">
        <div className="flex gap-4 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-sky-600" /> {dual.aLabel ?? "Actual"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-slate-300" /> {dual.bLabel ?? "Expected"}
          </span>
        </div>
        <div className="flex h-36 items-end gap-1.5">
          {dual.a.map((v, i) => (
            <div key={i} className="flex min-w-0 flex-1 flex-col items-center gap-1">
              <div className="flex h-28 w-full items-end justify-center gap-0.5">
                <div
                  className="w-[45%] rounded-t bg-sky-600"
                  style={{ height: `${(v / max) * 100}%` }}
                  title={formatValue ? formatValue(v) : String(v)}
                />
                <div
                  className="w-[45%] rounded-t bg-slate-300"
                  style={{ height: `${((dual.b[i] ?? 0) / max) * 100}%` }}
                  title={formatValue ? formatValue(dual.b[i] ?? 0) : String(dual.b[i] ?? 0)}
                />
              </div>
              {labels?.[i] ? (
                <span className="truncate text-[10px] text-muted-foreground">
                  {labels[i]}
                </span>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    );
  }

  const max = Math.max(...values, 1);
  return (
    <div className="flex h-36 items-end gap-1.5">
      {values.map((v, i) => (
        <div key={i} className="flex min-w-0 flex-1 flex-col items-center gap-1">
          <div
            className="w-full rounded-t bg-sky-600"
            style={{ height: `${(v / max) * 100}%` }}
            title={formatValue ? formatValue(v) : String(v)}
          />
          {labels?.[i] ? (
            <span className="truncate text-[10px] text-muted-foreground">{labels[i]}</span>
          ) : null}
        </div>
      ))}
    </div>
  );
}
