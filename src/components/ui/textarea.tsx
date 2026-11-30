import * as React from "react"
import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      data-form-autofocus={props.autoFocus || undefined}
      className={cn(
        "flex field-sizing-content min-h-16 w-full bg-muted px-3 py-2 text-sm transition-colors outline-none focus:outline-solid focus:outline-2 focus:outline-ring focus:outline-offset-[-2px] placeholder:text-muted-foreground aria-invalid:bg-danger-soft! aria-invalid:text-danger-foreground! disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
