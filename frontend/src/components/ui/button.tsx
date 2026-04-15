"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border text-sm font-medium outline-none transition-all focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    defaultVariants: {
      size: "default",
      variant: "default",
    },
    variants: {
      size: {
        default: "h-9 px-4",
        icon: "size-9",
        "icon-lg": "size-10",
        "icon-sm": "size-8",
        "icon-xl": "size-11 [&_svg:not([class*='size-'])]:size-5",
        "icon-xs": "size-7 rounded-md [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-10 px-6",
        sm: "h-8 gap-1.5 px-3 text-xs",
        xl: "h-11 px-8 text-base [&_svg:not([class*='size-'])]:size-5",
        xs: "h-7 gap-1 rounded-md px-2.5 text-xs [&_svg:not([class*='size-'])]:size-3.5",
      },
      variant: {
        default:
          "bg-primary text-primary-foreground border-primary shadow-sm hover:bg-primary/90 hover:shadow-md active:scale-[0.98]",
        primary:
          "bg-emerald-600 text-white border-emerald-600 shadow-sm hover:bg-emerald-700 hover:shadow-md active:scale-[0.98] dark:bg-emerald-500 dark:hover:bg-emerald-600",
        destructive:
          "bg-red-600 text-white border-red-600 shadow-sm hover:bg-red-700 hover:shadow-md active:scale-[0.98] dark:bg-red-500 dark:hover:bg-red-600",
        "destructive-outline":
          "bg-transparent text-red-600 border-red-300 hover:bg-red-50 hover:border-red-400 dark:text-red-400 dark:border-red-800 dark:hover:bg-red-950/50",
        ghost:
          "bg-transparent text-foreground border-transparent hover:bg-muted active:scale-[0.98]",
        link: 
          "bg-transparent text-primary border-transparent underline-offset-4 hover:underline",
        outline:
          "bg-transparent text-foreground border-input hover:bg-muted hover:border-foreground/20 active:scale-[0.98] dark:border-input/60 dark:hover:bg-input/32",
        secondary:
          "bg-muted text-foreground border-transparent hover:bg-muted/80 active:scale-[0.98]",
        success:
          "bg-emerald-600 text-white border-emerald-600 shadow-sm hover:bg-emerald-700 hover:shadow-md active:scale-[0.98] dark:bg-emerald-500 dark:hover:bg-emerald-600",
      },
    },
  },
);

interface ButtonProps extends useRender.ComponentProps<"button"> {
  variant?: VariantProps<typeof buttonVariants>["variant"];
  size?: VariantProps<typeof buttonVariants>["size"];
  isLoading?: boolean;
}

function Button({
  className,
  variant,
  size,
  isLoading,
  render,
  children,
  ...props
}: ButtonProps) {
  const typeValue: React.ButtonHTMLAttributes<HTMLButtonElement>["type"] =
    render ? undefined : "button";

  const content = (
    <>
      {isLoading && (
        <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      )}
      {children}
    </>
  );

  const defaultProps = {
    className: cn(buttonVariants({ className, size, variant })),
    "data-slot": "button",
    type: typeValue,
    disabled: isLoading,
    children: content,
  };

  return useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(defaultProps, props),
    render,
  });
}

export { Button, buttonVariants };
