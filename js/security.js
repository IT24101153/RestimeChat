/**
 * Security Utilities
 * Provides input validation, sanitization, and rate limiting
 */

const SecurityUtils = {
  /**
   * Sanitize HTML to prevent XSS attacks
   */
  sanitizeHTML(str) {
    if (typeof str !== 'string') return '';
    
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  },

  /**
   * Validate username
   */
  validateUsername(username) {
    if (!username || typeof username !== 'string') {
      return { valid: false, error: 'Username is required' };
    }

    const trimmed = username.trim();
    
    if (trimmed.length === 0) {
      return { valid: false, error: 'Username cannot be empty' };
    }

    if (trimmed.length > 30) {
      return { valid: false, error: 'Username must be 30 characters or less' };
    }

    // Check for suspicious patterns
    if (/<script|javascript:|onerror=/i.test(trimmed)) {
      return { valid: false, error: 'Username contains invalid characters' };
    }

    return { valid: true };
  },

  /**
   * Validate message content
   */
  validateMessage(message) {
    if (!message || typeof message !== 'string') {
      return { valid: false, error: 'Message is required' };
    }

    const trimmed = message.trim();
    
    if (trimmed.length === 0) {
      return { valid: false, error: 'Message cannot be empty' };
    }

    if (trimmed.length > 1000) {
      return { valid: false, error: 'Message must be 1000 characters or less' };
    }

    // Check for suspicious patterns
    if (/<script|javascript:|onerror=/i.test(trimmed)) {
      return { valid: false, error: 'Message contains invalid content' };
    }

    return { valid: true };
  },

  /**
   * Create a rate limiter
   * @param {number} maxActions - Maximum number of actions allowed
   * @param {number} timeWindow - Time window in milliseconds
   */
  createRateLimiter(maxActions, timeWindow) {
    const actions = [];

    return {
      canPerformAction() {
        const now = Date.now();
        
        // Remove old actions outside time window
        while (actions.length > 0 && actions[0] < now - timeWindow) {
          actions.shift();
        }

        // Check if we're at the limit
        if (actions.length >= maxActions) {
          return false;
        }

        // Record this action
        actions.push(now);
        return true;
      },

      getRemainingTime() {
        if (actions.length < maxActions) {
          return 0;
        }

        const now = Date.now();
        const oldestAction = actions[0];
        return timeWindow - (now - oldestAction);
      }
    };
  }
};

// Make it available globally
if (typeof window !== 'undefined') {
  window.SecurityUtils = SecurityUtils;
}
