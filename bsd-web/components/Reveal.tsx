"use client";

import { motion, MotionConfig } from "motion/react";

// Section entrance: a short fade and 12px rise once, when it scrolls into view. Reduced motion drops the travel.
// ponytail: motion's whileInView instead of reactbits AnimatedContent, which would pull in gsap for this one effect.
export default function Reveal({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        className={className}
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "0px 0px -10% 0px" }}
        transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
}
