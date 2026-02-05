import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, Menu, X } from 'lucide-react';

// Mobile-first responsive breakpoints hook
export const useBreakpoint = () => {
  const [breakpoint, setBreakpoint] = useState('mobile');

  useEffect(() => {
    const checkBreakpoint = () => {
      const width = window.innerWidth;
      if (width < 640) setBreakpoint('mobile');
      else if (width < 768) setBreakpoint('sm');
      else if (width < 1024) setBreakpoint('md');
      else if (width < 1280) setBreakpoint('lg');
      else setBreakpoint('xl');
    };

    checkBreakpoint();
    window.addEventListener('resize', checkBreakpoint);
    return () => window.removeEventListener('resize', checkBreakpoint);
  }, []);

  return breakpoint;
};

// Safe area detection for mobile devices
export const useSafeArea = () => {
  const [safeArea, setSafeArea] = useState({
    top: 0,
    right: 0,
    bottom: 0,
    left: 0
  });

  useEffect(() => {
    const updateSafeArea = () => {
      const computedStyle = getComputedStyle(document.documentElement);
      setSafeArea({
        top: parseInt(computedStyle.getPropertyValue('--sat') || '0'),
        right: parseInt(computedStyle.getPropertyValue('--sar') || '0'),
        bottom: parseInt(computedStyle.getPropertyValue('--sab') || '0'),
        left: parseInt(computedStyle.getPropertyValue('--sal') || '0')
      });
    };

    updateSafeArea();
    window.addEventListener('resize', updateSafeArea);
    return () => window.removeEventListener('resize', updateSafeArea);
  }, []);

  return safeArea;
};

// Mobile navigation header
export const MobileHeader = ({ 
  title, 
  onBack, 
  rightElement, 
  className = "",
  showBackButton = true 
}) => {
  const safeArea = useSafeArea();

  return (
    <div 
      className={`sticky top-0 z-40 bg-black/80 backdrop-blur-xl border-b border-white/10 ${className}`}
      style={{ paddingTop: `${safeArea.top}px` }}
    >
      <div className="flex items-center justify-between h-14 px-4">
        {showBackButton ? (
          <motion.button
            onClick={onBack}
            className="p-2 -ml-2 text-white hover:bg-white/10 rounded-lg"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
          >
            <ChevronLeft className="w-6 h-6" />
          </motion.button>
        ) : (
          <div className="w-10" />
        )}
        
        <h1 className="text-lg font-bold text-white text-center flex-1 truncate">
          {title}
        </h1>
        
        <div className="flex items-center gap-2">
          {rightElement}
        </div>
      </div>
    </div>
  );
};

// Bottom sheet component for mobile
export const BottomSheet = ({ 
  isOpen, 
  onClose, 
  children, 
  snapPoints = [0.9], 
  className = "" 
}) => {
  const [snapPoint, setSnapPoint] = useState(snapPoints[0]);
  const safeArea = useSafeArea();

  const handleDragEnd = (event, info) => {
    const velocity = info.velocity.y;
    const offset = info.offset.y;

    if (velocity > 500 || offset > 200) {
      onClose();
    } else {
      // Snap to closest point
      const closest = snapPoints.reduce((prev, curr) => {
        const currentPosition = window.innerHeight * (1 - curr);
        const prevPosition = window.innerHeight * (1 - prev);
        return Math.abs(currentPosition - (window.innerHeight - offset)) < 
               Math.abs(prevPosition - (window.innerHeight - offset)) ? curr : prev;
      });
      setSnapPoint(closest);
    }
  };

  return (
    <>
      {isOpen && (
        <motion.div
          className="fixed inset-0 bg-black/50 z-50"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        />
      )}
      
      <motion.div
        className={`fixed bottom-0 left-0 right-0 bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] rounded-t-3xl z-50 ${className}`}
        style={{ paddingBottom: `${safeArea.bottom}px` }}
        initial={{ y: "100%" }}
        animate={{ 
          y: isOpen ? `${(1 - snapPoint) * 100}%` : "100%"
        }}
        exit={{ y: "100%" }}
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={0.1}
        onDragEnd={handleDragEnd}
        transition={{ type: "spring", damping: 40, stiffness: 400 }}
      >
        {/* Drag handle */}
        <div className="flex justify-center pt-4 pb-2">
          <div className="w-10 h-1 bg-white/30 rounded-full" />
        </div>
        
        <div className="px-4 pb-4">
          {children}
        </div>
      </motion.div>
    </>
  );
};

// Pull to refresh component
export const PullToRefresh = ({ 
  onRefresh, 
  children, 
  threshold = 80, 
  className = "" 
}) => {
  const [isPulling, setIsPulling] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handlePan = (event, info) => {
    if (window.scrollY === 0 && info.delta.y > 0) {
      setIsPulling(true);
      setPullDistance(Math.max(0, Math.min(info.offset.y, threshold * 1.5)));
    }
  };

  const handlePanEnd = async (event, info) => {
    if (isPulling && info.offset.y > threshold) {
      setIsRefreshing(true);
      try {
        await onRefresh();
      } finally {
        setIsRefreshing(false);
      }
    }
    setIsPulling(false);
    setPullDistance(0);
  };

  const refreshProgress = Math.min(pullDistance / threshold, 1);

  return (
    <motion.div
      className={className}
      onPan={handlePan}
      onPanEnd={handlePanEnd}
    >
      {/* Pull indicator */}
      <motion.div
        className="relative overflow-hidden"
        animate={{ height: isPulling ? Math.max(60, pullDistance) : 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
      >
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-b from-[#00FF9C]/10 to-transparent">
          <motion.div
            className="w-8 h-8 border-2 border-[#00FF9C] rounded-full"
            animate={{ 
              rotate: isRefreshing ? 360 : refreshProgress * 360,
              scale: isRefreshing ? [1, 1.2, 1] : 1
            }}
            transition={isRefreshing ? 
              { duration: 1, repeat: Infinity, ease: "linear" } : 
              { duration: 0.2 }
            }
          />
        </div>
      </motion.div>
      
      {children}
    </motion.div>
  );
};

// Touch-friendly tab bar
export const MobileTabBar = ({ tabs, activeTab, onTabChange, className = "" }) => {
  const safeArea = useSafeArea();

  return (
    <div 
      className={`fixed bottom-0 left-0 right-0 bg-black/90 backdrop-blur-xl border-t border-white/10 z-40 ${className}`}
      style={{ paddingBottom: `${safeArea.bottom}px` }}
    >
      <div className="flex justify-around items-center h-16">
        {tabs.map((tab, index) => {
          const isActive = activeTab === index;
          return (
            <motion.button
              key={tab.id}
              className={`flex flex-col items-center justify-center px-3 py-2 min-w-0 flex-1 ${
                isActive ? 'text-[#00FF9C]' : 'text-gray-400'
              }`}
              onClick={() => onTabChange(index)}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <motion.div
                animate={{ scale: isActive ? 1.1 : 1 }}
                transition={{ duration: 0.2 }}
              >
                <tab.icon className="w-6 h-6 mb-1" />
              </motion.div>
              <span className="text-xs truncate">{tab.label}</span>
              
              {isActive && (
                <motion.div
                  className="absolute bottom-0 w-12 h-0.5 bg-[#00FF9C] rounded-full"
                  layoutId="activeTabIndicator"
                />
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};

// Swipeable cards stack for mobile
export const SwipeableStack = ({ items, onSwipe, className = "" }) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  const handleSwipe = (direction) => {
    onSwipe(items[currentIndex], direction);
    setCurrentIndex(prev => prev + 1);
  };

  if (currentIndex >= items.length) {
    return (
      <div className={`text-center py-20 ${className}`}>
        <p className="text-gray-400">No more items</p>
      </div>
    );
  }

  return (
    <div className={`relative h-96 ${className}`}>
      {items.slice(currentIndex, currentIndex + 3).map((item, index) => (
        <motion.div
          key={item.id}
          className="absolute inset-0 bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] rounded-2xl border border-white/10 p-6"
          style={{ zIndex: 3 - index }}
          initial={{ scale: 1 - index * 0.05, y: index * 10 }}
          animate={{ scale: 1 - index * 0.05, y: index * 10 }}
          drag={index === 0 ? "x" : false}
          dragConstraints={{ left: 0, right: 0 }}
          onDragEnd={(e, info) => {
            if (index === 0) {
              if (info.offset.x > 100) handleSwipe('right');
              else if (info.offset.x < -100) handleSwipe('left');
            }
          }}
          exit={{
            x: (info) => info.offset.x > 0 ? 300 : -300,
            opacity: 0,
            transition: { duration: 0.3 }
          }}
        >
          {item.content}
        </motion.div>
      ))}
    </div>
  );
};

export default {
  useBreakpoint,
  useSafeArea,
  MobileHeader,
  BottomSheet,
  PullToRefresh,
  MobileTabBar,
  SwipeableStack
};