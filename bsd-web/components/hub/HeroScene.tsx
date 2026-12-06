"use client";

import { MotionConfig, motion } from "motion/react";
import Waves from "@/components/rb/Waves";
import { MODULES, type ModuleKey } from "@/components/hub/modules";

// Backdrop for a module's navy hero: the same Swansea Bay sea as the homepage, tinted with the module's colour, and the
// module's own icon floating on the right with a slow signal ring, so each hub is recognisable before it is read.
// Drop it as the first child of a hero section that has `relative isolate overflow-hidden`.
export default function HeroScene({ mod }: { mod: ModuleKey }) {
  const m = MODULES[mod];
  return (
    <MotionConfig reducedMotion="user">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-x-0 bottom-0 h-3/4 [mask-image:linear-gradient(to_bottom,transparent,black_55%)]">
          <Waves lineColor={m.hex} accentColor="#38bdf8" spacing={16} amplitude={22} speed={0.5} opacity={0.35} rotation={-4} dpr={1} mouseInteraction={false} clickRipple={false} />
        </div>
        <div className="absolute right-[8%] top-1/2 hidden -translate-y-1/2 lg:block">
          <div className="relative flex size-56 items-center justify-center">
            <span className="absolute inset-0 rounded-full ring-1" style={{ ["--tw-ring-color" as string]: `${m.hex}26` }} />
            <span className="absolute inset-8 rounded-full ring-1" style={{ ["--tw-ring-color" as string]: `${m.hex}40` }} />
            <span className="absolute inset-8 rounded-full ring-1 motion-safe:animate-[signal_3.2s_ease-out_infinite]" style={{ ["--tw-ring-color" as string]: m.hex }} />
            <motion.span
              initial={{ scale: 0.6, opacity: 0, rotate: -8 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 220, damping: 18, delay: 0.15 }}
              className="flex size-24 items-center justify-center rounded-[28px] ring-1"
              style={{ background: `${m.hex}26`, color: m.hex, ["--tw-ring-color" as string]: `${m.hex}66` }}
            >
              <m.Icon className="size-11" strokeWidth={1.5} />
            </motion.span>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}
