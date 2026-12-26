import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { DomainShowcase } from "@/components/domains";
import { CastingShowcase } from "@/components/casting";

export const Route = createFileRoute("/domains")({
  head: () => ({
    meta: [
      { title: "Domain & Casting Emblems — SCU - The Archive" },
      {
        name: "description",
        content:
          "Interactive arcane Domain Expansion seals and 17 Magic Casting Emblems recreated in vector SVG and HTML5 Canvas.",
      },
    ],
  }),
  component: DomainsPage,
});

function DomainsPage() {
  const [tab, setTab] = useState<"domains" | "casting">("casting");

  return (
    <div className="min-h-screen bg-[#05070d] text-slate-100">
      <div className="border-b border-slate-800/70 bg-[#05070d]/95 px-4 py-3 sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <Link
            to="/abilities"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 transition hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Abilities Hub
          </Link>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTab("domains")}
              className={`whitespace-nowrap border px-3 py-1 text-xs font-medium transition ${
                tab === "domains"
                  ? "border-slate-100 bg-slate-100 text-slate-950"
                  : "border-slate-700/80 text-slate-300 hover:border-slate-400 hover:text-white"
              }`}
            >
              Domain Emblems (8)
            </button>
            <button
              type="button"
              onClick={() => setTab("casting")}
              className={`whitespace-nowrap border px-3 py-1 text-xs font-medium transition ${
                tab === "casting"
                  ? "border-slate-100 bg-slate-100 text-slate-950"
                  : "border-slate-700/80 text-slate-300 hover:border-slate-400 hover:text-white"
              }`}
            >
              Casting Emblems (17)
            </button>
            <Link
              to="/guardians"
              className="whitespace-nowrap border border-slate-700/80 px-3 py-1 text-xs font-medium text-slate-300 transition hover:border-slate-400 hover:text-white"
            >
              Guardian Crests (7)
            </Link>
            <Link
              to="/astral"
              className="whitespace-nowrap border border-slate-700/80 px-3 py-1 text-xs font-medium text-slate-300 transition hover:border-slate-400 hover:text-white"
            >
              Astral VFX (All)
            </Link>
          </div>
        </div>
      </div>
      {tab === "domains" ? <DomainShowcase /> : <CastingShowcase />}
    </div>
  );
}
