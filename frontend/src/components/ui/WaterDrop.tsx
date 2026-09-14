import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';

interface WaterDropProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  delay?: number;
}

/**
 * Компонент анимированной капли воды
 */
export function WaterDrop({ className, size = 'md', delay = 0 }: WaterDropProps) {
  const sizeMap = {
    sm: 'w-4 h-6',
    md: 'w-8 h-12',
    lg: 'w-12 h-18',
  };

  return (
    <motion.div
      className={cn(
        'relative',
        sizeMap[size],
        className
      )}
      initial={{ opacity: 0, y: -50 }}
      animate={{
        opacity: [0.3, 0.8, 0.3],
        y: [0, 30, 0],
        scale: [1, 1.1, 1],
      }}
      transition={{
        duration: 4,
        repeat: Infinity,
        delay,
        ease: 'easeInOut',
      }}
    >
      <svg
        viewBox="0 0 24 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
      >
        <path
          d="M12 35C17.5228 35 22 30.5228 22 25C22 19.4772 17.5228 15 12 15C6.47715 15 2 19.4772 2 25C2 30.5228 6.47715 35 12 35Z"
          fill="rgba(59, 130, 246, 0.3)"
          stroke="rgba(59, 130, 246, 0.4)"
          strokeWidth="1.5"
        />
        <path
          d="M12 15C12 15 7 5 12 1C17 5 12 15 12 15Z"
          fill="rgba(59, 130, 246, 0.5)"
          stroke="rgba(59, 130, 246, 0.4)"
          strokeWidth="1.5"
        />
        <ellipse
          cx="12"
          cy="28"
          rx="4"
          ry="2"
          fill="rgba(255, 255, 255, 0.3)"
        />
      </svg>
    </motion.div>
  );
}