"use client";

import Link from "next/link";

type Props = {
  title: string;
  subtitle: string;
  step: number;
  totalSteps: number;
  children: React.ReactNode;
};

export function TechWorkflowShell({ title, subtitle, step, totalSteps, children }: Props) {
  return (
    <div className="max-w-lg mx-auto space-y-6 pb-12">
      <div>
        <Link href="/tech" className="text-sm text-blue-700 hover:underline">
          ← All workflows
        </Link>
        <h1 className="text-2xl font-bold mt-2">{title}</h1>
        <p className="text-gray-600 mt-1">{subtitle}</p>
        <p className="text-xs text-gray-500 mt-2">
          Step {step} of {totalSteps}
        </p>
        <div className="mt-2 h-1.5 bg-gray-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-600 transition-all"
            style={{ width: `${(step / totalSteps) * 100}%` }}
          />
        </div>
      </div>
      {children}
    </div>
  );
}
