import Link from "next/link";

const WORKFLOWS = [
  {
    href: "/tech/receive",
    title: "Receive",
    desc: "New equipment at the dock",
    emoji: "📦",
  },
  {
    href: "/tech/store",
    title: "Store",
    desc: "Move to storage shelf",
    emoji: "🏷️",
  },
  {
    href: "/tech/deploy",
    title: "Deploy",
    desc: "Rack in the lab",
    emoji: "🔧",
  },
  {
    href: "/tech/transfer",
    title: "Transfer",
    desc: "Hand off custody",
    emoji: "🤝",
  },
] as const;

export default function TechLandingPage() {
  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Technician</h1>
        <p className="text-gray-600 mt-1">
          Pick a workflow. Scanner stays focused — scan, hear the result, scan again.
        </p>
      </div>
      <ul className="grid gap-3">
        {WORKFLOWS.map((w) => (
          <li key={w.href}>
            <Link
              href={w.href}
              className="flex items-center gap-4 rounded-xl border-2 border-gray-200 bg-white p-4 min-h-[72px] hover:border-blue-500 hover:bg-blue-50 transition-colors"
            >
              <span className="text-3xl" aria-hidden>
                {w.emoji}
              </span>
              <div>
                <span className="font-semibold text-lg">{w.title}</span>
                <p className="text-sm text-gray-600">{w.desc}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
