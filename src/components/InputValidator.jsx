import React, { useState, useCallback, useMemo } from 'react';
import { AlertCircle, CheckCircle } from 'lucide-react';

// Input validation rules
export const validationRules = {
  email: {
    pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    message: 'Please enter a valid email address'
  },
  handle: {
    pattern: /^[a-zA-Z0-9_]{3,20}$/,
    message: 'Handle must be 3-20 characters, letters, numbers, and underscores only'
  },
  password: {
    pattern: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
    message: 'Password must be at least 8 characters with uppercase, lowercase, number, and special character'
  },
  phone: {
    pattern: /^\+?[\d\s\-\(\)]{10,}$/,
    message: 'Please enter a valid phone number'
  },
  url: {
    pattern: /^https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)$/,
    message: 'Please enter a valid URL'
  }
};

// XSS and injection prevention
export const sanitizeInput = (input, allowHtml = false) => {
  if (typeof input !== 'string') return input;
  
  if (!allowHtml) {
    // Strip all HTML tags and encode special characters
    return input
      .replace(/<[^>]*>/g, '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;')
      .replace(/\//g, '&#x2F;');
  }
  
  // Allow basic HTML but sanitize dangerous content
  return input
    .replace(/<script[^>]*>.*?<\/script>/gi, '')
    .replace(/<iframe[^>]*>.*?<\/iframe>/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '');
};

// SQL injection prevention for search terms
export const sanitizeSearchTerm = (term) => {
  if (typeof term !== 'string') return '';
  
  return term
    .replace(/['";\\%_]/g, '') // Remove SQL special characters
    .replace(/\s+/g, ' ') // Normalize whitespace
    .trim()
    .substring(0, 100); // Limit length
};

// Rate limiting helper (client-side)
export const useClientRateLimit = (limit = 5, windowMs = 60000) => {
  const requests = useMemo(() => [], []);
  
  return useCallback(() => {
    const now = Date.now();
    
    // Remove old requests outside the window
    while (requests.length > 0 && requests[0] < now - windowMs) {
      requests.shift();
    }
    
    // Check if we've exceeded the limit
    if (requests.length >= limit) {
      return false;
    }
    
    // Add current request
    requests.push(now);
    return true;
  }, [requests, limit, windowMs]);
};

// Validated input component
export const ValidatedInput = ({ 
  type = 'text',
  validationRule,
  onValidChange,
  showValidation = true,
  ...props 
}) => {
  const [value, setValue] = useState(props.value || '');
  const [isValid, setIsValid] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const validateInput = useCallback((inputValue) => {
    if (!validationRule) return true;
    
    const sanitized = sanitizeInput(inputValue);
    const isValidFormat = validationRule.pattern.test(sanitized);
    
    setIsValid(isValidFormat);
    setErrorMessage(isValidFormat ? '' : validationRule.message);
    
    if (onValidChange) {
      onValidChange(sanitized, isValidFormat);
    }
    
    return isValidFormat;
  }, [validationRule, onValidChange]);

  const handleChange = useCallback((e) => {
    const inputValue = e.target.value;
    setValue(inputValue);
    validateInput(inputValue);
  }, [validateInput]);

  return (
    <div className="relative">
      <input
        {...props}
        type={type}
        value={value}
        onChange={handleChange}
        className={`${props.className} ${
          showValidation && value ? 
            (isValid ? 'border-green-500' : 'border-red-500') : ''
        }`}
      />
      
      {showValidation && value && (
        <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
          {isValid ? (
            <CheckCircle className="w-4 h-4 text-green-500" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-500" />
          )}
        </div>
      )}
      
      {showValidation && errorMessage && (
        <p className="text-red-500 text-xs mt-1">{errorMessage}</p>
      )}
    </div>
  );
};

// Form validation hook
export const useFormValidation = (initialValues = {}, validationRules = {}) => {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [isValid, setIsValid] = useState(false);

  const validateField = useCallback((name, value) => {
    const rule = validationRules[name];
    if (!rule) return true;

    const sanitized = sanitizeInput(value);
    const isFieldValid = rule.pattern.test(sanitized);
    
    setErrors(prev => ({
      ...prev,
      [name]: isFieldValid ? '' : rule.message
    }));

    return isFieldValid;
  }, [validationRules]);

  const validateAll = useCallback(() => {
    let allValid = true;
    const newErrors = {};

    Object.keys(validationRules).forEach(name => {
      const value = values[name] || '';
      const rule = validationRules[name];
      const sanitized = sanitizeInput(value);
      const isFieldValid = rule.pattern.test(sanitized);
      
      if (!isFieldValid) {
        newErrors[name] = rule.message;
        allValid = false;
      }
    });

    setErrors(newErrors);
    setIsValid(allValid);
    return allValid;
  }, [values, validationRules]);

  const updateValue = useCallback((name, value) => {
    const sanitized = sanitizeInput(value);
    setValues(prev => ({ ...prev, [name]: sanitized }));
    validateField(name, sanitized);
  }, [validateField]);

  const updateValues = useCallback((newValues) => {
    const sanitizedValues = {};
    Object.keys(newValues).forEach(key => {
      sanitizedValues[key] = sanitizeInput(newValues[key]);
    });
    setValues(sanitizedValues);
  }, []);

  return {
    values,
    errors,
    isValid,
    updateValue,
    updateValues,
    validateAll,
    validateField
  };
};

export default {
  validationRules,
  sanitizeInput,
  sanitizeSearchTerm,
  useClientRateLimit,
  ValidatedInput,
  useFormValidation
};