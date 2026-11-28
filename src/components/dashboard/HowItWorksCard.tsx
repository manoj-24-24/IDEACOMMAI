import { Card } from "@/components/shared/Card";
import { SparkBarIcon, ShieldIcon } from "@/components/shared/icons";

const STEPS = [
  {
    number: "01",
    title: "Speak or type",
    copy: "Record a thought in your own words, or write it down.",
  },
  {
    number: "02",
    title: "Structure the idea",
    copy: "Transcript, keywords and key points organised in one place.",
  },
  {
    number: "03",
    title: "Send with confidence",
    copy: "Choose purpose, audience, tone and format, then generate the message.",
  },
];

export function HowItWorksCard() {
  return (
    <Card>
      <div className="flex items-center gap-2">
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <SparkBarIcon className="h-4 w-4" />
        </span>
        <h2 className="text-sm font-semibold text-slate-900">How it works</h2>
      </div>

      <ol className="mt-4 space-y-3.5">
        {STEPS.map((step) => (
          <li key={step.number} className="flex gap-3">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[10px] font-semibold text-slate-500">
              {step.number}
            </span>
            <div>
              <p className="text-[13px] font-medium text-slate-800">{step.title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{step.copy}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-5 border-t border-slate-100 pt-4">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <ShieldIcon className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-[13px] font-semibold text-slate-800">Private by design</h3>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
              Ideas are temporary. Audio never leaves this tab and nothing is written to a database.
            </p>
          </div>
        </div>
      </div>
    </Card>
  );
}
