import {Sparkles, Star, Zap, Circle} from "lucide-react";

const DEFAULT_SHAPES = [
  {Icon: Sparkles, className: "top-[6%] left-[4%] h-12 w-12 text-max-magenta animate-float"},
  {Icon: Star, className: "top-[18%] right-[8%] h-8 w-8 text-max-yellow animate-float-reverse fill-current"},
  {Icon: Zap, className: "top-[55%] left-[2%] h-10 w-10 text-max-cyan animate-wiggle fill-current"},
  {Icon: Circle, className: "top-[70%] right-[5%] h-14 w-14 text-max-orange animate-float opacity-60"},
  {Icon: Star, className: "bottom-[8%] left-[10%] h-9 w-9 text-max-purple animate-bounce-subtle fill-current"},
  {Icon: Sparkles, className: "bottom-[20%] right-[12%] h-7 w-7 text-max-cyan animate-float-reverse"},
  {emoji: "🚀", className: "top-[35%] right-[3%] text-5xl md:text-6xl animate-bounce-subtle"},
  {emoji: "✨", className: "top-[45%] left-[6%] text-4xl animate-pulse"},
];

/**
 * Absolutely-positioned decorative layer. Drop inside any `relative` parent.
 * Purely decorative — hidden from screen readers and pointer events.
 */
const FloatingShapes = ({shapes = DEFAULT_SHAPES}) => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
    >
      {shapes.map((shape, i) =>
        shape.Icon ? (
          <shape.Icon
            key={i}
            className={`${shape.className} stroke-[2.5px] drop-shadow-lg will-change-transform`}
          />
        ) : (
          <span
            key={i}
            className={`absolute select-none ${shape.className} drop-shadow-lg will-change-transform`}
          >
            {shape.emoji}
          </span>
        )
      )}
    </div>
  );
};

export default FloatingShapes;
