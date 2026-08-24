import * as React from "react"
import * as TabsPrimitive from "@radix-ui/react-tabs"

import { cn } from "@/lib/utils"

const Tabs = TabsPrimitive.Root

const TabsList = React.forwardRef(({ className, ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn(
      "inline-flex h-14 items-center justify-center rounded-full border-4 border-max-yellow bg-max-muted/80 p-1.5 backdrop-blur-sm shadow-glow",
      className
    )}
    {...props} />
))
TabsList.displayName = TabsPrimitive.List.displayName

const TabsTrigger = React.forwardRef(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      "inline-flex h-full items-center justify-center whitespace-nowrap rounded-full px-6 font-heading text-sm uppercase tracking-widest text-white/70 transition-all duration-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-max-cyan focus-visible:ring-offset-2 focus-visible:ring-offset-max-purple disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-gradient-to-r data-[state=active]:from-max-magenta data-[state=active]:via-max-purple data-[state=active]:to-max-cyan data-[state=active]:font-black data-[state=active]:text-white hover:text-max-cyan data-[state=active]:hover:text-white",
      className
    )}
    {...props} />
))
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName

const TabsContent = React.forwardRef(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(
      "mt-2 ring-offset-background focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-max-yellow focus-visible:ring-offset-2 focus-visible:ring-offset-max-bg",
      className
    )}
    {...props} />
))
TabsContent.displayName = TabsPrimitive.Content.displayName

export { Tabs, TabsList, TabsTrigger, TabsContent }
