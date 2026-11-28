import { Button, type ButtonSize, type ButtonVariant } from "@/components/shared/Button";
import { LockIcon } from "@/components/shared/icons";

/**
 * An action that is intentionally not wired up yet.
 *
 * The button is genuinely disabled and the reason is stated in plain text next
 * to it, so nothing looks interactive when it is not.
 */
export function ComingSoonButton({
  label,
  hint,
  variant = "primary",
  size = "md",
  className = "",
}: {
  label: string;
  hint: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}) {
  return (
    <div className={className}>
      <span title={`${label} — ${hint}`} className="block">
        <Button variant={variant} size={size} disabled className="w-full">
          <LockIcon className="h-4 w-4" />
          {label}
        </Button>
      </span>
      <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-slate-400">
        <LockIcon className="mt-0.5 h-3 w-3 shrink-0" />
        <span>{hint}</span>
      </p>
    </div>
  );
}
