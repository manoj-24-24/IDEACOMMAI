import { Badge } from "@/components/shared/Badge";
import { CheckIcon } from "@/components/shared/icons";

const ASSURANCES = ["Voice or typing", "Session-only ideas", "No sign-up required"];

export function WelcomePanel() {
  return (
    <section className="relative overflow-hidden pt-9 sm:pt-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-10 h-52 w-52 rounded-full bg-brand-gradient opacity-[0.07] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-20 top-24 h-44 w-44 rounded-full bg-indigo-400 opacity-[0.08] blur-3xl"
      />

      <Badge tone="brand">
        <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
        Private session · nothing is saved
      </Badge>

      <h1 className="mt-4 max-w-3xl text-3xl font-semibold leading-[1.12] tracking-[-0.03em] text-slate-900 sm:text-4xl lg:text-[2.9rem]">
        What&apos;s on your mind{" "}
        <span className="text-gradient">today?</span>
      </h1>

      <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-slate-500 sm:text-base">
        Speak freely. We&apos;ll turn your thoughts into clear communication.
      </p>

      <ul className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
        {ASSURANCES.map((item) => (
          <li key={item} className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <CheckIcon className="h-3.5 w-3.5 text-indigo-500" />
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}
