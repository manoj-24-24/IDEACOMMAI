import { WAVEFORM_BAR_COUNT } from "@/lib/audio/recorder";

/**
 * Live microphone waveform. Bar heights come from the analyser's frequency
 * data; when inactive the bars rest at a thin baseline.
 */
export function Waveform({
  levels,
  active,
  barCount = WAVEFORM_BAR_COUNT,
}: {
  levels: number[];
  active: boolean;
  barCount?: number;
}) {
  const bars =
    levels.length === barCount ? levels : new Array(barCount).fill(0) as number[];

  return (
    <div
      className="flex h-12 max-w-full items-center justify-center gap-[3px] overflow-hidden"
      aria-hidden="true"
      data-active={active ? "true" : "false"}
    >
      {bars.map((level, index) => (
        <span
          key={index}
          className={`w-[3px] rounded-full transition-[height,background-color] duration-100 ease-out ${
            active ? "bg-rose-400" : "bg-slate-200"
          }`}
          style={{ height: `${Math.max(4, Math.round(level * 40))}px` }}
        />
      ))}
    </div>
  );
}
