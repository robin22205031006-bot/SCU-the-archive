import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { AstralShowcase } from "@/components/astral";

export const Route = createFileRoute("/astral")({
  head: () => ({
    meta: [
      { title: "Astral & VFX Emblems — SCU - The Archive" },
      {
        name: "description",
        content:
          "Interactive gallery of 27 Astral & VFX Emblems with live Element / Ability palette recoloring, additive Canvas particle FX, and Ambient, Charge, and Release states.",
      },
    ],
  }),
  component: AstralPage,
});

function AstralPage() {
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
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="whitespace-nowrap border border-slate-100 bg-slate-100 px-3 py-1 text-xs font-medium text-slate-950">
              Astral VFX (All)
            </span>
            <Link
              to="/guardians"
              className="whitespace-nowrap border border-slate-700/80 px-3 py-1 text-xs font-medium text-slate-300 transition hover:border-slate-400 hover:text-white"
            >
              Guardian Crests (7)
            </Link>
            <Link
              to="/domains"
              className="whitespace-nowrap border border-slate-700/80 px-3 py-1 text-xs font-medium text-slate-300 transition hover:border-slate-400 hover:text-white"
            >
              Domains (8) &amp; Casting (17)
            </Link>
          </div>
        </div>
      </div>
      <AstralShowcase />
    </div>
  );
}
