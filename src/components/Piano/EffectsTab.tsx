import {
  Fragment,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { motion, AnimatePresence, Reorder } from "motion/react";
import { ChevronRight, Waves } from "lucide-react";
import {
  createEffectNode,
  type EffectNode,
  type EffectType,
} from "@/lib/effects";
import { EffectCard } from "./EffectCard";
import { EffectPalette } from "./EffectPalette";
import { GhostCard } from "./GhostCard";

const DRAG_ACTIVATION_DISTANCE_PX = 6;
const RACK_DROP_TOLERANCE_PX = 30;

function DropIndicator() {
  return (
    <motion.div
      initial={{ opacity: 0, scaleX: 0.5 }}
      animate={{ opacity: 1, scaleX: 1 }}
      exit={{ opacity: 0, scaleX: 0.5 }}
      className="mx-1 w-0.5 self-stretch rounded-full bg-accent-base/80 shadow-[0_0_8px] shadow-accent-base/60"
    />
  );
}

/** The slot under the pointer, or null when it is away from the rack. */
function findDropIndex(rack: HTMLElement, x: number, y: number) {
  const { left, right, top, bottom } = rack.getBoundingClientRect();
  if (x < left || x > right) return null;
  if (y < top - RACK_DROP_TOLERANCE_PX || y > bottom + RACK_DROP_TOLERANCE_PX) {
    return null;
  }

  const cards = [...rack.querySelectorAll("[data-effect-card]")];
  const index = cards.findIndex((card) => {
    const rect = card.getBoundingClientRect();
    return x < rect.left + rect.width / 2;
  });
  return index === -1 ? cards.length : index;
}

interface NewEffectDrag {
  type: EffectType;
  x: number;
  y: number;
  dropIndex: number | null;
}

interface EffectsTabProps {
  effectChain: EffectNode[];
  onChange: (effectChain: EffectNode[]) => void;
}

// Existing cards use Reorder; palette-to-rack drags use global pointer events.
export function EffectsTab({ effectChain, onChange }: EffectsTabProps) {
  const rackRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<NewEffectDrag | null>(null);

  const insertEffect = (type: EffectType, index: number) => {
    onChange([
      ...effectChain.slice(0, index),
      createEffectNode(type),
      ...effectChain.slice(index),
    ]);
  };

  const watchForDrag = (type: EffectType, start: ReactPointerEvent) => {
    if (start.button !== 0) return;
    let isDragging = false;
    let dropIndex: number | null = null;
    const listeners = new AbortController();
    const { signal } = listeners;

    const handleMove = ({ clientX: x, clientY: y }: PointerEvent) => {
      // A small wobble is still a click, which appends the effect.
      const distance = Math.max(
        Math.abs(x - start.clientX),
        Math.abs(y - start.clientY),
      );
      if (!isDragging && distance <= DRAG_ACTIVATION_DISTANCE_PX) return;
      if (!rackRef.current) return;

      isDragging = true;
      document.body.style.cursor = "grabbing";
      dropIndex = findDropIndex(rackRef.current, x, y);
      setDrag({ type, x, y, dropIndex });
    };

    const endDrag = () => {
      listeners.abort();
      document.body.style.cursor = "";
      setDrag(null);
    };

    const handleUp = () => {
      if (dropIndex !== null) insertEffect(type, dropIndex);
      endDrag();
    };

    document.addEventListener("pointermove", handleMove, { signal });
    document.addEventListener("pointerup", handleUp, { signal });
    document.addEventListener("pointercancel", endDrag, { signal });
  };

  return (
    <>
      <div className="p-3 sm:p-4">
        <EffectPalette
          onAdd={(type) => insertEffect(type, effectChain.length)}
          onPointerDown={watchForDrag}
        />

        <div
          ref={rackRef}
          role="region"
          aria-label="Active effects chain"
          className={`flex min-h-20 items-start overflow-x-auto overscroll-x-contain rounded-xl pb-2 outline-offset-4 transition-[outline] [scrollbar-width:thin] ${
            drag ? "outline-2 outline-accent-base/50 outline-dashed" : ""
          }`}
        >
          {effectChain.length === 0 && !drag ? (
            <div className="flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-ui-border py-3 text-ui-muted transition-opacity duration-300 sm:py-4 starting:opacity-0">
              <Waves size={20} />
              <p className="text-center text-sm">
                Tap an effect above to add it, or drag one in here.
              </p>
            </div>
          ) : (
            <Reorder.Group
              axis="x"
              values={effectChain}
              onReorder={onChange}
              as="div"
              className="flex items-start"
            >
              <AnimatePresence initial={false}>
                {effectChain.map((effect, index) => (
                  <Fragment key={effect.id}>
                    <AnimatePresence>
                      {drag?.dropIndex === index && <DropIndicator />}
                    </AnimatePresence>
                    <div data-effect-card>
                      <EffectCard
                        effect={effect}
                        onChange={(next) =>
                          onChange(
                            effectChain.map((other) =>
                              other.id === next.id ? next : other,
                            ),
                          )
                        }
                        onRemove={() =>
                          onChange(
                            effectChain.filter(({ id }) => id !== effect.id),
                          )
                        }
                      />
                    </div>
                    {index < effectChain.length - 1 && (
                      <motion.div
                        className="flex shrink-0 items-center self-stretch px-1"
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.5 }}
                        transition={{ delay: 0.1 }}
                      >
                        <ChevronRight size={16} />
                      </motion.div>
                    )}
                  </Fragment>
                ))}
                <AnimatePresence key="drop-end">
                  {drag?.dropIndex === effectChain.length && <DropIndicator />}
                </AnimatePresence>
              </AnimatePresence>
            </Reorder.Group>
          )}
        </div>
      </div>

      {drag && <GhostCard type={drag.type} x={drag.x} y={drag.y} />}
    </>
  );
}
