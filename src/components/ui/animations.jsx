import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// Advanced animation presets
export const animations = {
  // Page transitions
  pageTransition: {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -20 },
    transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] }
  },

  // Staggered children
  stagger: {
    container: {
      animate: {
        transition: {
          staggerChildren: 0.1,
          delayChildren: 0.2
        }
      }
    },
    item: {
      initial: { opacity: 0, y: 30 },
      animate: { 
        opacity: 1, 
        y: 0,
        transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] }
      }
    }
  },

  // Floating action button
  fab: {
    whileHover: { 
      scale: 1.1,
      boxShadow: "0 20px 40px rgba(0,255,156,0.3)"
    },
    whileTap: { scale: 0.9 },
    initial: { scale: 0 },
    animate: { scale: 1 },
    transition: { type: "spring", stiffness: 500, damping: 30 }
  },

  // Card hover effects
  card: {
    whileHover: { 
      y: -8, 
      transition: { duration: 0.2 } 
    },
    whileTap: { scale: 0.98 }
  },

  // Modal/drawer animations
  modal: {
    overlay: {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0 }
    },
    content: {
      initial: { opacity: 0, scale: 0.9, y: 50 },
      animate: { 
        opacity: 1, 
        scale: 1, 
        y: 0,
        transition: { type: "spring", stiffness: 300, damping: 30 }
      },
      exit: { opacity: 0, scale: 0.9, y: 50 }
    }
  },

  // Mobile swipe gestures
  swipe: {
    left: { x: -100, opacity: 0 },
    right: { x: 100, opacity: 0 },
    up: { y: -100, opacity: 0 },
    down: { y: 100, opacity: 0 }
  },

  // Loading states
  pulse: {
    animate: {
      scale: [1, 1.05, 1],
      opacity: [1, 0.8, 1],
      transition: {
        duration: 2,
        repeat: Infinity,
        ease: "easeInOut"
      }
    }
  },

  // Success/error feedback
  feedback: {
    success: {
      initial: { scale: 0, rotate: -180 },
      animate: { 
        scale: 1, 
        rotate: 0,
        transition: { 
          type: "spring",
          stiffness: 500,
          damping: 25
        }
      }
    },
    error: {
      animate: {
        x: [-10, 10, -10, 10, 0],
        transition: { duration: 0.4 }
      }
    }
  }
};

// Advanced animation components
export const PageTransition = ({ children, ...props }) => (
  <motion.div
    {...animations.pageTransition}
    {...props}
  >
    {children}
  </motion.div>
);

export const StaggerContainer = ({ children, className = "" }) => (
  <motion.div
    className={className}
    variants={animations.stagger.container}
    initial="initial"
    animate="animate"
  >
    {React.Children.map(children, (child, index) => (
      <motion.div
        key={index}
        variants={animations.stagger.item}
      >
        {child}
      </motion.div>
    ))}
  </motion.div>
);

export const FloatingActionButton = ({ children, onClick, className = "", ...props }) => (
  <motion.button
    className={`fixed bottom-6 right-6 w-16 h-16 bg-gradient-to-r from-[#00FF9C] to-[#5A00FF] text-black rounded-full flex items-center justify-center shadow-lg z-50 ${className}`}
    onClick={onClick}
    {...animations.fab}
    {...props}
  >
    {children}
  </motion.button>
);

export const AnimatedCard = ({ children, className = "", ...props }) => (
  <motion.div
    className={`bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10 rounded-2xl ${className}`}
    {...animations.card}
    {...props}
  >
    {children}
  </motion.div>
);

// Gesture-enabled components for mobile
export const SwipeableCard = ({ 
  children, 
  onSwipeLeft, 
  onSwipeRight, 
  onSwipeUp, 
  onSwipeDown,
  className = "" 
}) => {
  const [dragDirection, setDragDirection] = React.useState(null);

  const handleDragEnd = (event, info) => {
    const threshold = 100;
    const velocity = 500;

    if (Math.abs(info.offset.x) > threshold || Math.abs(info.velocity.x) > velocity) {
      if (info.offset.x > 0) {
        onSwipeRight && onSwipeRight();
        setDragDirection('right');
      } else {
        onSwipeLeft && onSwipeLeft();
        setDragDirection('left');
      }
    } else if (Math.abs(info.offset.y) > threshold || Math.abs(info.velocity.y) > velocity) {
      if (info.offset.y > 0) {
        onSwipeDown && onSwipeDown();
        setDragDirection('down');
      } else {
        onSwipeUp && onSwipeUp();
        setDragDirection('up');
      }
    }
  };

  return (
    <motion.div
      className={className}
      drag
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      dragElastic={0.2}
      onDragEnd={handleDragEnd}
      animate={dragDirection ? animations.swipe[dragDirection] : {}}
      transition={{ duration: 0.3 }}
    >
      {children}
    </motion.div>
  );
};

// Loading animation component
export const PulseLoader = ({ size = "md", className = "" }) => {
  const sizeClasses = {
    sm: "w-4 h-4",
    md: "w-8 h-8",
    lg: "w-12 h-12"
  };

  return (
    <motion.div
      className={`${sizeClasses[size]} bg-gradient-to-r from-[#00FF9C] to-[#5A00FF] rounded-full ${className}`}
      {...animations.pulse}
    />
  );
};

// Modal with advanced animations
export const AnimatedModal = ({ isOpen, onClose, children }) => (
  <AnimatePresence>
    {isOpen && (
      <>
        <motion.div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50"
          {...animations.modal.overlay}
          onClick={onClose}
        />
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          {...animations.modal.content}
        >
          <div onClick={(e) => e.stopPropagation()}>
            {children}
          </div>
        </motion.div>
      </>
    )}
  </AnimatePresence>
);

export default {
  animations,
  PageTransition,
  StaggerContainer,
  FloatingActionButton,
  AnimatedCard,
  SwipeableCard,
  PulseLoader,
  AnimatedModal
};