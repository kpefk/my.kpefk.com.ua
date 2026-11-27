import type { ComponentProps } from "react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function HeaderIconButton({ className, ...props }: ComponentProps<typeof Button>) {
  return (
    <Button
      variant="ghost"
      size="icon"
      className={cn(
        "size-10 rounded-xl text-muted-foreground hover:bg-accent hover:text-foreground",
        className,
      )}
      {...props}
    />
  )
}
