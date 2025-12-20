
import React from 'react';
import { motion } from 'framer-motion';
import { cn } from "@/lib/utils";

interface GlowingTextProps {
  children: React.ReactNode;
  glowColor?: string;
  className?: string;
  animate?: boolean;
  pulseIntensity?: number;
}

const GlowingText: React.FC<GlowingTextProps> = ({ 
  children, 
  glowColor = "rgba(0, 255, 204, 0.8)",
  className = "",
  animate = true,
  pulseIntensity = 1.2,
}) => {
  return animate ? (
    <motion.span
      className={cn("relative z-10", className)}
      style={{
        textShadow: `0 0 10px ${glowColor}`,
      }}
      animate={{ 
        textShadow: [
          `0 0 4px ${glowColor}`,
          `0 0 ${8 * pulseIntensity}px ${glowColor}`,
          `0 0 4px ${glowColor}`
        ]
      }}
      transition={{ 
        duration: 2, 
        ease: "easeInOut", 
        repeat: Infinity,
        repeatType: "reverse" 
      }}
    >
      {children}
    </motion.span>
  ) : (
    <span
      className={cn("relative z-10", className)}
      style={{
        textShadow: `0 0 10px ${glowColor}`,
      }}
    >
      {children}
    </span>
  );
};

export default GlowingText;
