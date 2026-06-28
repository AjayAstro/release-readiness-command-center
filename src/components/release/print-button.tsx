"use client";

import { Printer } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";

export function PrintButton({ children, ...props }: ButtonProps) {
  return (
    <Button variant="secondary" onClick={() => window.print()} {...props}>
      <Printer className="h-4 w-4" aria-hidden />
      {children ?? "Print or save as PDF"}
    </Button>
  );
}
