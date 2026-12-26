import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { GuardianShowcase } from "@/components/guardians";

export const Route = createFileRoute("/guardians")({
  head: () => ({
    meta: [
      { title: "Elemental Guardian Crests & Domains — SCU - The Archive" },
      {
        name: "description",
        content:
          "Interactive 7-Guardian Apex Elemental Crest Pantheon featuring volumetric SVG emblems, HTML5 Canvas particles, Awakening states, horizon light beams, and Web Audio tones.",
      },
    ],
  }),
  component: GuardiansPage,
});

function GuardiansPage() {
  return (
    <div className="min-h-screen bg-[#04060a] text-slate-100">
      <div className="border-b border-slate-800/70 bg-[#04060a]/95 px-4 py-3 sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <Link
            to="/abilities"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 transition hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Abilities Hub
          </Link>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="whitespace-nowrap border border-slate-100 bg-slate-100 px-3 py-1 text-xs font-medium text-slate-950">
              Guardian Crests (7)
            </span>
            <Link
              to="/domains"
              className="whitespace-nowrap border border-slate-700/80 px-3 py-1 text-xs font-medium text-slate-300 transition hover:border-slate-400 hover:text-white"
            >
              Domains (8) &amp; Casting (17)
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
      <GuardianShowcase />
    </div>
  );
}
