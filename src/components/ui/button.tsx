
import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex flex-row items-center justify-center gap-2 rounded-md text-sm font-medium [&_svg]:shrink-0 ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        "dashboard-cta": "bg-dashboard-on-ink text-dashboard-ink border border-dashboard-on-ink hover:bg-dashboard-soft-ink shadow-dashboard focus-visible:ring-dashboard-on-ink focus-visible:ring-offset-dashboard-ink",
        primary: "rounded-full bg-action-ink text-action-paper font-urbanist font-bold hover:bg-action-ink/85",
        "pill-white": "rounded-full border border-action-ink/15 bg-action-paper text-action-ink font-urbanist font-bold hover:bg-action-paper/85",
        "pill-blue": "rounded-full bg-action-blue text-action-on-blue font-urbanist font-bold hover:bg-action-blue/90",
        google: "rounded-full bg-action-blue text-action-on-blue hover:bg-action-blue/90",
        outline: "rounded-full border border-input bg-background hover:bg-accent hover:text-accent-foreground",
        contrast: "rounded-full border bg-foreground/10 text-foreground hover:bg-foreground/20",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-6 py-2.5",
        sm: "h-9 px-3",
        lg: "h-11 px-8",
        icon: "h-10 w-10",
        full: "h-10 px-6 py-2.5 w-full",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? "span" : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
