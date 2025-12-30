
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
  glowColor,
  className = "",
  animate = true,
  pulseIntensity = 1.2,
}) => {
  // Use CSS variable based glow that adapts to theme
  const defaultGlow = "hsl(155 39% 50% / 0.6)";
  const glow = glowColor || defaultGlow;
  
  return animate ? (
    <motion.span
      className={cn("relative z-10 text-primary font-semibold", className)}
      animate={{ 
        opacity: [1, 0.85, 1]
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
      className={cn("relative z-10 text-primary font-semibold", className)}
    >
      {children}
    </span>
  );
};

export default GlowingText;
