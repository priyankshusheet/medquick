
import React from 'react';
import { motion } from 'framer-motion';
import { cn } from "@/lib/utils";

interface DNALoaderProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  color?: string;
}

const DNALoader: React.FC<DNALoaderProps> = ({ 
  className,
  size = 'md',
  color = "#00FFCC"
}) => {
  const sizes = {
    sm: { height: 40, width: 80, dotSize: 3 },
    md: { height: 60, width: 120, dotSize: 4 },
    lg: { height: 80, width: 160, dotSize: 5 }
  };

  const { height, width, dotSize } = sizes[size];
  const strandCount = 10;
  const dotsPerStrand = 6;
  
  const strand = (index: number) => {
    return (
      <motion.div
        key={index}
        className="absolute top-0 left-0 right-0 flex justify-center"
        style={{
          height: `${height}px`,
          transform: `translateY(${(index/strandCount) * height}px)`
        }}
        animate={{
          y: [0, height/strandCount, 0],
        }}
        transition={{
          duration: 2.5,
          ease: "easeInOut",
          repeat: Infinity,
          delay: index * 0.15,
        }}
      >
        {[...Array(dotsPerStrand)].map((_, dotIndex) => {
          const isLeft = dotIndex % 2 === 0;
          const xPos = isLeft 
            ? -width/4 + (dotIndex/dotsPerStrand) * (width/2)
            : width/4 - (dotIndex/dotsPerStrand) * (width/2);
          
          return (
            <motion.div
              key={dotIndex}
              className="absolute rounded-full"
              style={{
                backgroundColor: color,
                width: `${dotSize}px`,
                height: `${dotSize}px`,
                left: '50%',
                marginLeft: `${xPos}px`,
                opacity: 0.2 + (dotIndex / dotsPerStrand) * 0.8
              }}
              animate={{
                scale: [1, 1.5, 1],
              }}
              transition={{
                duration: 2,
                ease: "easeInOut",
                repeat: Infinity,
                delay: (index * 0.1) + (dotIndex * 0.05)
              }}
            />
          );
        })}
      </motion.div>
    );
  };

  return (
    <div 
      className={cn("relative", className)}
      style={{ width: `${width}px`, height: `${height}px` }}
    >
      {[...Array(strandCount)].map((_, index) => strand(index))}
    </div>
  );
};

export default DNALoader;
