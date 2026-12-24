import { createFileRoute } from "@tanstack/react-router";
import { SilkShowcasePage } from "@/components/silk-showcase-page";

export const Route = createFileRoute("/_authenticated/silk")({
  component: SilkShowcasePage,
});
