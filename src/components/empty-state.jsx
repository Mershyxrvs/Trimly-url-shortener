import {Link2, Sparkles, Zap} from "lucide-react";
import {CreateLink} from "./create-link";

const EmptyState = () => {
  return (
    <div className="relative flex flex-col items-center gap-8 rounded-3xl border-4 border-dashed border-max-purple bg-max-muted/40 px-8 py-20 text-center backdrop-blur-sm">
      {/* Floating decorative icons */}
      <Sparkles
        aria-hidden="true"
        className="absolute top-6 left-8 h-10 w-10 stroke-[2px] text-max-magenta opacity-40 animate-float"
      />
      <Zap
        aria-hidden="true"
        className="absolute top-10 right-10 h-8 w-8 stroke-[2px] text-max-cyan opacity-30 animate-float-reverse fill-current"
      />
      <Sparkles
        aria-hidden="true"
        className="absolute bottom-8 left-12 h-7 w-7 stroke-[2px] text-max-yellow opacity-25 animate-wiggle"
      />

      {/* Main icon with glow */}
      <div className="relative">
        <div className="absolute inset-0 rounded-full bg-max-magenta/20 blur-3xl animate-pulse" />
        <span className="relative flex h-28 w-28 items-center justify-center rounded-full border-4 border-dashed border-max-magenta/50 bg-max-bg/60 shadow-glow">
          <Link2 className="h-14 w-14 stroke-[2.5px] text-max-magenta" />
        </span>
      </div>

      {/* Text */}
      <div className="space-y-3">
        <h2 className="font-heading text-4xl font-black uppercase tracking-tight text-white text-shadow-double md:text-5xl">
          No links{" "}
          <span className="text-gradient">yet!</span>
        </h2>
        <p className="mx-auto max-w-md text-lg font-medium text-white/60">
          Create your first short link and watch the magic happen. Your
          dashboard will light up with clicks, cities, and devices.
        </p>
      </div>

      {/* CTA */}
      <CreateLink />
    </div>
  );
};

export default EmptyState;
