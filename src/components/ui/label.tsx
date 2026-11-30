"use client"

import * as React from "react"
import { cn } from "cn"

// mb-1.5 gives every label breathing room above its field.
// For inline rows (e.g. a label next to a switch) pass className="mb-0".
function Label({ className, ...props }: React.ComponentProps<"label">) {
  return (
    <label
      data-slot="label"
      className={cn(
        "mb-1.5 flex items-center gap-2 text-[13px] leading-none font-medium text-foreground/80 select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
}

export { Label }