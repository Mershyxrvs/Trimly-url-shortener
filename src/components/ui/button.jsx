import * as React from "react";
import {Slot} from "@radix-ui/react-slot";
import {cva} from "class-variance-authority";

import {cn} from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-heading uppercase tracking-widest transition-all duration-300 ease-out focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-max-cyan focus-visible:ring-offset-4 focus-visible:ring-offset-max-purple disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        /* Gradient across 3 accents + clashing yellow border + glow */
        default:
          "border-4 border-max-yellow bg-gradient-to-r from-max-magenta via-max-purple to-max-cyan bg-[length:200%_auto] font-black text-white shadow-glow hover:bg-[position:right_center] hover:shadow-glow-lg hover:scale-110 active:scale-95",
        /* The app's loud CTAs — magenta→orange chaos with cyan border */
        destructive:
          "border-4 border-max-cyan bg-gradient-to-r from-max-orange via-max-magenta to-max-purple bg-[length:200%_auto] font-black text-white shadow-glow hover:bg-[position:right_center] hover:shadow-glow-lg hover:scale-110 active:scale-95",
        /* Inverse dashed treatment — fills solid on hover */
        secondary:
          "border-4 border-dashed border-max-cyan bg-transparent font-bold text-max-cyan hover:border-solid hover:bg-max-cyan hover:text-max-bg hover:scale-105 active:scale-95",
        /* Hard stacked shadow — presses into its own shadow */
        outline:
          "border-4 border-max-yellow bg-max-muted/50 font-black text-white shadow-multi hover:-translate-x-1 hover:-translate-y-1 hover:shadow-multi-lg active:translate-x-0 active:translate-y-0 active:shadow-none",
        ghost:
          "rounded-xl text-white font-bold hover:bg-max-magenta/20 hover:text-max-cyan hover:scale-110 active:scale-95",
        link: "text-max-magenta underline-offset-4 hover:underline hover:text-max-cyan",
      },
      size: {
        default: "h-11 px-6 text-sm md:text-base",
        sm: "h-9 px-4 text-xs md:text-sm",
        lg: "h-14 px-10 text-base md:text-lg",
        icon: "h-11 w-11 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

const Button = React.forwardRef(
  ({className, variant, size, asChild = false, ...props}, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({variant, size, className}))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export {Button, buttonVariants};
