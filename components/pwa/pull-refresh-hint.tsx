"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";

const GROUP = 3;

function toGroups(text: string) {
  const groups: string[] = [];
  for (let i = 0; i < text.length; i += GROUP) {
    groups.push(text.slice(i, i + GROUP));
  }
  return groups;
}

function Bubble({ armed }: { armed: boolean }) {
  return (
    <motion.span
      aria-hidden="true"
      className="size-2.5 shrink-0 rounded-full bg-[#C91D2E]"
      animate={{ scale: armed ? 1.12 : 1 }}
      transition={{ type: "spring", stiffness: 380, damping: 22 }}
    />
  );
}

export function PullRefreshHint({
  text,
  active,
  armed = false,
}: {
  text: string;
  active: boolean;
  armed?: boolean;
}) {
  const reduceMotion = useReducedMotion();
  const groups = toGroups(text);
  const columnHeight = Math.max(88, text.length * 7.4);

  if (!active && reduceMotion) return null;

  return (
    <div className="flex flex-col items-center gap-2">
      <Bubble armed={armed} />
      <div
        className="flex w-7 items-center justify-center overflow-hidden rounded-full bg-[#C91D2E] shadow-[0_8px_20px_rgba(201,29,46,0.35)]"
        style={{ height: columnHeight }}
      >
        <p className="m-0 origin-center -rotate-90 whitespace-nowrap text-[11px] font-bold tracking-wide text-white">
          {reduceMotion ? (
            text
          ) : (
            <AnimatePresence mode="wait">
              {active ? (
                <motion.span
                  key={text}
                  className="inline-flex"
                  initial="hidden"
                  animate="shown"
                  exit="hidden"
                  variants={{
                    shown: { transition: { staggerChildren: 0.045 } },
                    hidden: { transition: { staggerChildren: 0.025, staggerDirection: -1 } },
                  }}
                >
                  {groups.map((group, index) => (
                    <motion.span
                      key={`${text}-${index}`}
                      className="inline-block whitespace-pre"
                      variants={{
                        hidden: { opacity: 0, filter: "blur(4px)" },
                        shown: { opacity: 1, filter: "blur(0px)" },
                      }}
                      transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
                    >
                      {group}
                    </motion.span>
                  ))}
                </motion.span>
              ) : null}
            </AnimatePresence>
          )}
        </p>
      </div>
      <Bubble armed={armed} />
    </div>
  );
}
