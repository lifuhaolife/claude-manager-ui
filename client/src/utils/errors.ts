/**
 * User-friendly error messages and error handling utilities
 */

export interface UserError {
  title: string
  message: string
  action?: string
  severity: 'error' | 'warning' | 'info'
}

/**
 * Map technical errors to user-friendly messages
 */
export function getUserError(error: unknown, context?: string): UserError {
  // Network errors
  if (error instanceof TypeError && error.message.includes('fetch')) {
    return {
      title: 'Network Error',
      message: 'Unable to connect to the server. Please check your internet connection and try again.',
      action: 'Retry',
      severity: 'error',
    }
  }

  // API error responses
  if (error && typeof error === 'object' && 'status' in error) {
    const response = error as { status: number; statusText?: string }

    switch (response.status) {
      case 400:
        return {
          title: 'Invalid Request',
          message: 'The request was invalid. Please check your input and try again.',
          action: 'Check Input',
          severity: 'error',
        }

      case 401:
        return {
          title: 'Authentication Required',
          message: 'You need to be authenticated to perform this action.',
          action: 'Log In',
          severity: 'error',
        }

      case 403:
        return {
          title: 'Access Denied',
          message: 'You do not have permission to perform this action.',
          severity: 'error',
        }

      case 404:
        return {
          title: 'Not Found',
          message: context
            ? `${context} was not found.`
            : 'The requested resource was not found.',
          severity: 'error',
        }

      case 409:
        return {
          title: 'Conflict',
          message: 'This resource already exists. Please use a different name.',
          action: 'Use Different Name',
          severity: 'warning',
        }

      case 429:
        return {
          title: 'Too Many Requests',
          message: 'You are making requests too quickly. Please wait a moment and try again.',
          action: 'Wait and Retry',
          severity: 'warning',
        }

      case 500:
        return {
          title: 'Server Error',
          message: 'An unexpected error occurred on our server. Our team has been notified.',
          action: 'Try Again Later',
          severity: 'error',
        }

      case 503:
        return {
          title: 'Service Unavailable',
          message: 'The service is temporarily unavailable. Please try again in a few minutes.',
          action: 'Try Again',
          severity: 'error',
        }

      default:
        return {
          title: 'Request Failed',
          message: `Request failed with status ${response.status}: ${response.statusText || 'Unknown error'}`,
          severity: 'error',
        }
    }
  }

  // Validation errors
  if (error && typeof error === 'object' && 'error' in error) {
    const validationError = error as { error: string; message?: string; details?: Array<{ field: string; message: string }> }

    if (validationError.error === 'Validation failed' && validationError.details) {
      const messages = validationError.details.map(d => `${d.field}: ${d.message}`).join(', ')
      return {
        title: 'Validation Error',
        message: `Please fix the following issues: ${messages}`,
        action: 'Fix Issues',
        severity: 'warning',
      }
    }

    return {
      title: 'Error',
      message: validationError.message || validationError.error,
      severity: 'error',
    }
  }

  // Path security errors
  if (error instanceof Error && error.message.includes('outside allowed directories')) {
    return {
      title: 'Invalid Path',
      message: 'The specified path is not allowed. Please choose a different location.',
      action: 'Choose Different Location',
      severity: 'error',
    }
  }

  // File system errors
  if (error instanceof Error) {
    if (error.message.includes('ENOENT')) {
      return {
        title: 'File Not Found',
        message: 'The specified file or directory does not exist.',
        severity: 'error',
      }
    }

    if (error.message.includes('EACCES') || error.message.includes('EPERM')) {
      return {
        title: 'Permission Denied',
        message: 'You do not have permission to access this file or directory.',
        severity: 'error',
      }
    }

    if (error.message.includes('ENOSPC')) {
      return {
        title: 'Disk Full',
        message: 'There is not enough disk space to complete this operation.',
        severity: 'error',
      }
    }

    // Generic error
    return {
      title: 'Error',
      message: error.message || 'An unexpected error occurred. Please try again.',
      severity: 'error',
    }
  }

  // Unknown error
  return {
    title: 'Unexpected Error',
    message: 'An unexpected error occurred. Please try again or contact support if the problem persists.',
    severity: 'error',
  }
}

/**
 * Format error for display in toast notifications
 */
export function formatErrorForToast(error: unknown, context?: string): { title: string; description: string } {
  const userError = getUserError(error, context)
  return {
    title: userError.title,
    description: userError.message,
  }
}

/**
 * Get actionable suggestions for common errors
 */
export function getErrorSuggestions(errorType: string): string[] {
  const suggestions: Record<string, string[]> = {
    'Network Error': [
      'Check your internet connection',
      'Verify the server is running (npm run dev)',
      'Try refreshing the page',
      'Check if firewall is blocking the connection',
    ],
    'Not Found': [
      'Verify the resource exists',
      'Check for typos in the name',
      'Refresh the page to get latest data',
    ],
    'Validation Error': [
      'Check all required fields are filled',
      'Ensure names follow the correct format (lowercase, alphanumeric, dashes)',
      'Verify content is not too large',
    ],
    'Permission Denied': [
      'Check file permissions',
      'Run as administrator if needed',
      'Verify the directory is writable',
    ],
    'Conflict': [
      'Choose a different name',
      'Delete the existing resource first',
      'Use the edit function instead of create',
    ],
  }

  return suggestions[errorType] || [
    'Try refreshing the page',
    'Check the browser console for details',
    'Contact support if the problem persists',
  ]
}