import { useRef, type ReactNode } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';

export const LUXURY_EASE = [0.16, 1, 0.3, 1] as const;

interface EditorialRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  immediate?: boolean;
}

export function EditorialReveal({
  children,
  className = '',
  delay = 0,
  y = 18,
  immediate = false,
}: EditorialRevealProps) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  if (immediate) {
    return (
      <motion.div
        initial={{ opacity: 0, y }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, delay, ease: LUXURY_EASE }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.7, delay, ease: LUXURY_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface ParallaxFrameProps {
  children: ReactNode;
  className?: string;
  offset?: number;
}

export function ParallaxFrame({
  children,
  className = '',
  offset = 22,
}: ParallaxFrameProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });

  const y = useTransform(scrollYProgress, [0, 1], [-offset, offset]);

  return (
    <div ref={containerRef} className={`relative overflow-hidden ${className}`}>
      {prefersReduced ? (
        <div className="w-full h-full">{children}</div>
      ) : (
        <motion.div
          style={{ y }}
          className="w-full h-full scale-[1.08] will-change-transform"
        >
          {children}
        </motion.div>
      )}
    </div>
  );
}

export function HairlineRule({ className = '' }: { className?: string }) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={`h-px w-full bg-[#E5E0D5] ${className}`} aria-hidden="true" />;
  }

  return (
    <motion.div
      initial={{ scaleX: 0, opacity: 0.4 }}
      whileInView={{ scaleX: 1, opacity: 1 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 0.85, ease: LUXURY_EASE }}
      className={`h-px w-full origin-left bg-[#E5E0D5] ${className}`}
      aria-hidden="true"
    />
  );
}
