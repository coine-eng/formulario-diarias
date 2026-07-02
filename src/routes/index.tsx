import { createFileRoute } from "@tanstack/react-router";
import { Wizard } from "@/components/wizard/Wizard";
import bg from "@/assets/background.png.asset.json";

export const Route = createFileRoute("/")({
  component: Index,
});

function Index() {
  return (
    <div className="relative min-h-dvh">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 bg-cover bg-center bg-no-repeat opacity-90"
        style={{ backgroundImage: `url(${bg.url})` }}
      />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 bg-background/60"
      />
      <Wizard />
    </div>
  );
}
