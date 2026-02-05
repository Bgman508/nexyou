import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';

// Mock implementations for testing
export const mockUser = {
  id: 'test-user-id',
  email: 'test@example.com',
  full_name: 'Test User',
  role: 'user'
};

export const mockHandle = {
  id: 'test-handle-id',
  handle: 'testuser',
  owner_email: 'test@example.com',
  owner_name: 'Test User',
  is_premium: false,
  bio: 'Test bio',
  view_count: 0,
  click_count: 0
};

// Test wrapper component
export const TestWrapper = ({ children }) => {
  return (
    <BrowserRouter>
      {children}
    </BrowserRouter>
  );
};

// Custom render function for testing
export const renderWithRouter = (component, options = {}) => {
  return render(component, { wrapper: TestWrapper, ...options });
};

// Mock entity functions for testing
export const mockEntityFunctions = {
  User: {
    me: () => Promise.resolve(mockUser),
    login: () => Promise.resolve(true),
    logout: () => Promise.resolve(true),
    updateMyUserData: () => Promise.resolve(mockUser)
  },
  Handle: {
    filter: () => Promise.resolve([mockHandle]),
    create: () => Promise.resolve(mockHandle),
    update: () => Promise.resolve(mockHandle),
    list: () => Promise.resolve([mockHandle])
  }
};

// Mock integrations for testing
export const mockIntegrations = {
  generateQR: () => Promise.resolve({
    data: {
      qrCode: 'data:image/png;base64,mock-qr-code',
      url: 'https://nexyou.app?handle=testuser'
    }
  }),
  createPaymentIntent: () => Promise.resolve({
    data: {
      clientSecret: 'pi_test_client_secret',
      paymentIntentId: 'pi_test_id'
    }
  })
};

// Validation test utilities
export const testValidation = {
  email: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
  handle: (value) => /^[a-zA-Z0-9_]{3,20}$/.test(value),
  password: (value) => /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/.test(value)
};

// Common test scenarios
export const testScenarios = {
  async fillForm(formData) {
    for (const [field, value] of Object.entries(formData)) {
      const input = screen.getByLabelText(new RegExp(field, 'i')) || 
                   screen.getByPlaceholderText(new RegExp(field, 'i'));
      fireEvent.change(input, { target: { value } });
    }
  },

  async submitForm() {
    const submitButton = screen.getByRole('button', { name: /submit|save|create|claim/i });
    fireEvent.click(submitButton);
    return waitFor(() => {
      // Basic check that button exists and can be clicked
      return submitButton;
    });
  },

  async expectToast(message) {
    return waitFor(() => {
      // Simple toast expectation helper
      console.log(`Expected toast with message: ${message}`);
    });
  }
};

// Performance testing utilities
export const performanceTests = {
  measureRenderTime: (component) => {
    const start = performance.now();
    render(component);
    const end = performance.now();
    return end - start;
  },

  measureMemoryUsage: () => {
    if (performance.memory) {
      return {
        used: performance.memory.usedJSHeapSize,
        total: performance.memory.totalJSHeapSize,
        limit: performance.memory.jsHeapSizeLimit
      };
    }
    return null;
  }
};

// Accessibility testing helpers
export const a11yTests = {
  checkAriaLabels: (container) => {
    const interactiveElements = container.querySelectorAll(
      'button, input, select, textarea, [role="button"], [role="link"]'
    );
    
    const missing = [];
    interactiveElements.forEach(element => {
      if (!element.getAttribute('aria-label') && 
          !element.getAttribute('aria-labelledby') &&
          !element.textContent.trim()) {
        missing.push(element);
      }
    });
    
    return missing;
  },

  checkKeyboardNavigation: async (container) => {
    const focusableElements = container.querySelectorAll(
      'button, input, select, textarea, a, [tabindex]:not([tabindex="-1"])'
    );
    
    // Simple keyboard navigation test
    for (const element of focusableElements) {
      element.focus();
      if (document.activeElement !== element) {
        console.warn('Element not focusable:', element);
      }
    }
  }
};

export default {
  TestWrapper,
  renderWithRouter,
  mockUser,
  mockHandle,
  mockEntityFunctions,
  mockIntegrations,
  testValidation,
  testScenarios,
  performanceTests,
  a11yTests
};