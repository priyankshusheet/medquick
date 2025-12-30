
import React from 'react';
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface AnimatedButtonProps extends React.ComponentProps<typeof Button> {
  glowColor?: string;
  hoverScale?: number;
}

const AnimatedButton: React.FC<AnimatedButtonProps> = ({ 
  children, 
  glowColor = "rgba(107, 190, 156, 0.8)", 
  hoverScale = 1.05,
  className,
  ...props 
}) => {
  const buttonVariants = {
    hover: { 
      scale: hoverScale,
      boxShadow: `0 0 15px ${glowColor}`
    },
    tap: { scale: 0.98 }
  };

  const shimmerVariants = {
    initial: { x: "-100%" },
    hover: { x: "100%" }
  };

  return (
    <motion.div
      variants={buttonVariants}
      whileHover="hover"
      whileTap="tap"
      transition={{ type: "spring", stiffness: 400, damping: 17 }}
    >
      <Button className={cn("relative overflow-hidden transition-all", className)} {...props}>
        <motion.span 
          className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent"
          variants={shimmerVariants}
          initial="initial"
          whileHover="hover"
          transition={{ duration: 0.8, ease: "easeInOut" }}
        />
        <span className="relative z-10">{children}</span>
      </Button>
    </motion.div>
  );
};

export default AnimatedButton;
