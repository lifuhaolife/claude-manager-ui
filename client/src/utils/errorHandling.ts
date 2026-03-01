import { toast } from 'sonner'

export interface ApiError {
  error: string
  message?: string
  details?: Array<{
    field: string
    message: string
  }>
}

/**
 * Handles API errors consistently across the application
 */
export class ApiErrorHandler {
  static disableToast() {
    // Toast disabled
  }

  static enableToast() {
    // Toast enabled
  }

  static handle(error: unknown, customMessage?: string): ApiError {
    console.error('API Error:', error)

    // If it's a Response object (fetch error)
    if (error instanceof Response || (error && typeof error === 'object' && 'status' in error)) {
      return this.handleResponseError(error as Response, customMessage)
    }

    // If it's a standard Error
    if (error instanceof Error) {
      return {
        error: 'Error',
        message: customMessage || error.message,
      }
    }

    // Unknown error type
    return {
      error: 'Unknown Error',
      message: customMessage || 'An unexpected error occurred',
    }
  }

  private static handleResponseError(response: Response, customMessage?: string): ApiError {
    const status = response.status
    let message = customMessage
    let error = 'Error'

    switch (status) {
      case 400:
        error = 'Bad Request'
        message = message || 'Invalid request. Please check your input.'
        break
      case 401:
        error = 'Unauthorized'
        message = message || 'You are not authorized to perform this action.'
        break
      case 403:
        error = 'Forbidden'
        message = message || 'Access denied.'
        break
      case 404:
        error = 'Not Found'
        message = message || 'The requested resource was not found.'
        break
      case 429:
        error = 'Too Many Requests'
        message = message || 'You are making requests too quickly. Please wait a moment.'
        break
      case 500:
        error = 'Server Error'
        message = message || 'A server error occurred. Please try again later.'
        break
      case 503:
        error = 'Service Unavailable'
        message = message || 'The service is temporarily unavailable. Please try again later.'
        break
      default:
        error = 'Error'
        message = message || `Request failed with status ${status}`
    }

    return { error, message }
  }

  /**
   * Wraps an async function with error handling
   */
  static wrap<T extends (...args: any[]) => Promise<any>>(
    fn: T,
    customMessage?: string
  ): T {
    return (async (...args: Parameters<T>) => {
      try {
        return await fn(...args)
      } catch (error) {
        const apiError = this.handle(error, customMessage)
        throw apiError
      }
    }) as T
  }
}

/**
 * Hook for handling API errors in components
 */
export function useApiError() {
  const handleError = (error: unknown, customMessage?: string) => {
    const apiError = ApiErrorHandler.handle(error, customMessage)

    // Show toast notification
    toast.error(apiError.error, {
      description: apiError.message,
    })

    return apiError
  }

  return { handleError }
}