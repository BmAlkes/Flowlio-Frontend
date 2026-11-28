import { Box, type BoxProps } from "../ui/box";
import { cn } from "@/lib/utils";
import type { FC } from "react";

export const PageWrapper: FC<BoxProps> = ({ className, children }) => {
  return (
    <Box
      className={cn(
        "bg-background border-[2px] rounded-xl border-border p-4 sm:p-6 min-h-[calc(100dvh-7.5rem)]",
        className
      )}
    >
      {children}
    </Box>
  );
};
