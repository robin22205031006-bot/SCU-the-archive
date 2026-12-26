import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { CastingShowcase } from "@/components/casting";

export const Route = createFileRoute("/casting")({
  head: () => ({
    meta: [
      { title: "Magic Casting Emblems — SCU - The Archive" },
      {
        name: "description",
        content:
          "Interactive gallery of 17 Gothic & Occult and Elemental & Arcane casting seals with Idle, Channeling, and Cast Burst animations.",
      },
    ],
  }),
  component: CastingPage,
});

function CastingPage() {
  return (
    <div className="min-h-screen bg-[#05070d] text-slate-100">
      <div className="border-b border-slate-800/70 bg-[#05070d]/95 px-4 py-3 sm:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <Link
            to="/abilities"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 transition hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Abilities Hub
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/astral"
              className="text-xs font-medium text-slate-300 transition hover:text-white"
            >
              Astral VFX (All)
            </Link>
            <Link
              to="/guardians"
              className="text-xs font-medium text-slate-300 transition hover:text-white"
            >
              Guardian Crests (7)
            </Link>
            <Link
              to="/domains"
              className="text-xs font-medium text-slate-400 transition hover:text-white"
            >
              Domains (8)
            </Link>
          </div>
        </div>
      </div>
      <CastingShowcase />
    </div>
  );
}
