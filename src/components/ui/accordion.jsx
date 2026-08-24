import * as React from "react"
import * as AccordionPrimitive from "@radix-ui/react-accordion"
import { ChevronDown } from "lucide-react"

import { cn } from "@/lib/utils"

const Accordion = AccordionPrimitive.Root

const AccordionItem = React.forwardRef(({ className, ...props }, ref) => (
  <AccordionPrimitive.Item
    ref={ref}
    className={cn("border-b-4 border-dashed border-max-purple/70", className)}
    {...props} />
))
AccordionItem.displayName = "AccordionItem"

const AccordionTrigger = React.forwardRef(({ className, children, ...props }, ref) => (
  <AccordionPrimitive.Header className="flex">
    <AccordionPrimitive.Trigger
      ref={ref}
      className={cn(
        "group flex flex-1 items-center justify-between gap-4 py-5 text-left font-heading text-lg font-bold uppercase tracking-wide transition-all duration-300 hover:text-max-cyan [&[data-state=open]>svg]:rotate-180 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-max-yellow focus-visible:ring-offset-2 focus-visible:ring-offset-max-bg",
        className
      )}
      {...props}>
      {children}
      <ChevronDown className="h-6 w-6 shrink-0 stroke-[2.5px] text-max-magenta transition-transform duration-300 group-hover:animate-bounce-subtle" />
    </AccordionPrimitive.Trigger>
  </AccordionPrimitive.Header>
))
AccordionTrigger.displayName = AccordionPrimitive.Trigger.displayName

const AccordionContent = React.forwardRef(({ className, children, ...props }, ref) => (
  <AccordionPrimitive.Content
    ref={ref}
    className="overflow-hidden border-l-4 border-solid border-max-cyan/60 pl-4 text-base leading-relaxed text-white/80 transition-all data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down"
    {...props}>
    <div className={cn("pb-5 pt-1", className)}>{children}</div>
  </AccordionPrimitive.Content>
))

AccordionContent.displayName = AccordionPrimitive.Content.displayName

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent }
