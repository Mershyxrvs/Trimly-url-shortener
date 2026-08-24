import * as React from "react";

import {cn} from "@/lib/utils";

const Input = React.forwardRef(({className, type, ...props}, ref) => {
  return (
    <input
      type={type}
      className={cn(
        "flex h-14 w-full rounded-full border-4 border-max-magenta bg-max-muted/50 px-6 py-4 text-lg font-bold text-white backdrop-blur-sm transition-all duration-300 placeholder:font-medium placeholder:text-white/40 focus:border-max-cyan focus:bg-max-muted focus:shadow-[0_0_20px_rgba(0,245,212,0.35)] focus:outline-none focus:ring-4 focus:ring-max-cyan/30 focus:ring-offset-2 focus:ring-offset-max-purple disabled:cursor-not-allowed disabled:opacity-50",
        "file:mr-4 file:h-auto file:cursor-pointer file:rounded-full file:border-2 file:border-dashed file:border-max-yellow file:bg-transparent file:px-4 file:py-1.5 file:text-sm file:font-bold file:text-max-yellow hover:file:bg-max-yellow/10",
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Input.displayName = "Input";

export {Input};
