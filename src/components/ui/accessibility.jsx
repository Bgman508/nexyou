import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

// Screen reader only text
export const ScreenReaderOnly = ({ children }) => (
  <span className="sr-only">
    {children}
  </span>
);

// Skip to content link
export const SkipLink = ({ href = "#main-content", children = "Skip to main content" }) => (
  <a
    href={href}
    className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 bg-white text-black px-4 py-2 rounded-md z-[9999] focus:outline-none focus:ring-2 focus:ring-[#00FF9C]"
  >
    {children}
  </a>
);

// Focus trap for modals
export const FocusTrap = ({ children, isActive = true }) => {
  const trapRef = useRef();

  useEffect(() => {
    if (!isActive) return;

    const handleKeyDown = (e) => {
      if (e.key !== 'Tab') return;

      const focusableElements = trapRef.current?.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );

      if (!focusableElements?.length) return;

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === firstElement) {
          lastElement.focus();
          e.preventDefault();
        }
      } else {
        if (document.activeElement === lastElement) {
          firstElement.focus();
          e.preventDefault();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isActive]);

  return <div ref={trapRef}>{children}</div>;
};

// Accessible button with proper ARIA
export const AccessibleButton = ({ 
  children, 
  onClick, 
  disabled = false, 
  loading = false,
  ariaLabel,
  ariaDescribedBy,
  className = "",
  variant = "primary",
  size = "md",
  ...props 
}) => {
  const variants = {
    primary: "bg-gradient-to-r from-[#00FF9C] to-[#5A00FF] text-black hover:shadow-lg",
    secondary: "bg-white/10 text-white hover:bg-white/20",
    ghost: "text-white hover:bg-white/10"
  };

  const sizes = {
    sm: "px-3 py-1.5 text-sm",
    md: "px-4 py-2 text-base",
    lg: "px-6 py-3 text-lg"
  };

  return (
    <motion.button
      className={`
        ${variants[variant]} 
        ${sizes[size]} 
        rounded-lg font-medium transition-all duration-200 
        focus:outline-none focus:ring-2 focus:ring-[#00FF9C] focus:ring-offset-2 focus:ring-offset-black
        disabled:opacity-50 disabled:cursor-not-allowed
        ${className}
      `}
      onClick={onClick}
      disabled={disabled || loading}
      aria-label={ariaLabel}
      aria-describedby={ariaDescribedBy}
      aria-busy={loading}
      whileHover={!disabled ? { scale: 1.02 } : {}}
      whileTap={!disabled ? { scale: 0.98 } : {}}
      {...props}
    >
      {loading ? (
        <>
          <motion.div
            className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full mr-2"
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          />
          <ScreenReaderOnly>Loading</ScreenReaderOnly>
          Loading...
        </>
      ) : (
        children
      )}
    </motion.button>
  );
};

// High contrast mode toggle
export const HighContrastToggle = () => {
  const [highContrast, setHighContrast] = React.useState(false);

  useEffect(() => {
    if (highContrast) {
      document.documentElement.classList.add('high-contrast');
    } else {
      document.documentElement.classList.remove('high-contrast');
    }
  }, [highContrast]);

  return (
    <AccessibleButton
      onClick={() => setHighContrast(!highContrast)}
      variant="ghost"
      ariaLabel={`${highContrast ? 'Disable' : 'Enable'} high contrast mode`}
      className="p-2"
    >
      {highContrast ? '🔆' : '🔅'}
    </AccessibleButton>
  );
};

// Reduced motion preference
export const useReducedMotion = () => {
  const [prefersReducedMotion, setPrefersReducedMotion] = React.useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const handleChange = () => setPrefersReducedMotion(mediaQuery.matches);
    mediaQuery.addEventListener('change', handleChange);

    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  return prefersReducedMotion;
};

// Keyboard navigation helper
export const useKeyboardNavigation = (items, onSelect) => {
  const [selectedIndex, setSelectedIndex] = React.useState(0);

  const handleKeyDown = React.useCallback((e) => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => (prev + 1) % items.length);
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => (prev - 1 + items.length) % items.length);
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        onSelect(items[selectedIndex], selectedIndex);
        break;
    }
  }, [items, selectedIndex, onSelect]);

  return { selectedIndex, handleKeyDown };
};

// Accessible form input
export const AccessibleInput = ({ 
  label, 
  error, 
  helpText,
  required = false,
  className = "",
  ...props 
}) => {
  const inputId = React.useId();
  const errorId = React.useId();
  const helpId = React.useId();

  return (
    <div className={`space-y-2 ${className}`}>
      <label 
        htmlFor={inputId}
        className="block text-sm font-medium text-white"
      >
        {label}
        {required && (
          <span className="text-red-400 ml-1" aria-label="required">*</span>
        )}
      </label>
      
      <input
        id={inputId}
        className={`
          w-full px-3 py-2 bg-white/5 border rounded-lg text-white placeholder-gray-400
          focus:outline-none focus:ring-2 focus:ring-[#00FF9C] focus:border-transparent
          ${error ? 'border-red-400' : 'border-white/20'}
        `}
        aria-invalid={!!error}
        aria-describedby={`${error ? errorId : ''} ${helpText ? helpId : ''}`.trim()}
        {...props}
      />
      
      {helpText && (
        <p id={helpId} className="text-sm text-gray-400">
          {helpText}
        </p>
      )}
      
      {error && (
        <p id={errorId} className="text-sm text-red-400" role="alert">
          {error}
        </p>
      )}
    </div>
  );
};

// Live region for dynamic content announcements
export const LiveRegion = ({ message, priority = "polite" }) => (
  <div
    aria-live={priority}
    aria-atomic="true"
    className="sr-only"
  >
    {message}
  </div>
);

export default {
  ScreenReaderOnly,
  SkipLink,
  FocusTrap,
  AccessibleButton,
  HighContrastToggle,
  useReducedMotion,
  useKeyboardNavigation,
  AccessibleInput,
  LiveRegion
};