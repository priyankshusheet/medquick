
import React from 'react';
import { motion } from 'framer-motion';
import { cn } from "@/lib/utils";

interface XPProgressBarProps {
  currentXP: number;
  maxXP: number;
  level: number;
  className?: string;
}

const XPProgressBar: React.FC<XPProgressBarProps> = ({ 
  currentXP, 
  maxXP, 
  level,
  className
}) => {
  const percentage = Math.min((currentXP / maxXP) * 100, 100);
  
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <div className="flex justify-between items-center">
        <span className="text-xs font-medium text-white/70">
          XP: {currentXP}/{maxXP}
        </span>
        <span className="text-xs font-medium bg-background-paper px-2 py-1 rounded-full text-primary-main">
          Level {level}
        </span>
      </div>
      <div className="h-2 bg-background-accent rounded-full overflow-hidden">
        <motion.div
          className="h-full bg-gradient-to-r from-primary-main to-secondary-main rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
      </div>
    </div>
  );
};

export default XPProgressBar;
