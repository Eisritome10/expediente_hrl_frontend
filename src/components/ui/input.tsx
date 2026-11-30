import * as React from "react"
import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      data-form-autofocus={props.autoFocus || undefined}
      className={cn(
        "h-8 w-full min-w-0 [&[type=number]]:font-mono [&[type=number]]:tabular-nums [&[type=date]]:font-mono [&[type=date]]:tabular-nums bg-muted px-3 py-1 text-sm transition-colors outline-none focus:outline-solid focus:outline-2 focus:outline-ring focus:outline-offset-[-2px] selection:bg-primary selection:text-primary-foreground file:inline-flex file:h-7 file:border-0 file:bg-muted file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none aria-invalid:bg-danger-soft! aria-invalid:text-danger-foreground! disabled:cursor-not-allowed disabled:opacity-50",
        "",
        "",
        className
      )}
      {...props}
    />
  )
}

export { Input }
