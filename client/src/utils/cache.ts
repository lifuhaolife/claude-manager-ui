/**
 * Simple cache implementation with stale-while-revalidate strategy
 * Reduces API calls and improves response times
 */

interface CacheEntry<T> {
  data: T
  timestamp: number
  stale: boolean
}

class APICache {
  private cache = new Map<string, CacheEntry<any>>()
  private pendingRequests = new Map<string, Promise<any>>()

  /**
   * Get data from cache or fetch if stale/missing
   * Stale-while-revalidate: returns stale data immediately, revalidates in background
   */
  async get<T>(
    key: string,
    fetcher: () => Promise<T>,
    maxAge: number = 60000 // Default: 1 minute
  ): Promise<T> {
    const entry = this.cache.get(key)
    const now = Date.now()

    // If we have fresh data, return it
    if (entry && !entry.stale && (now - entry.timestamp) < maxAge) {
      return entry.data
    }

    // If we have stale data, return it but revalidate in background
    if (entry && entry.data) {
      // Trigger background revalidation
      this.revalidate(key, fetcher, maxAge)
      return entry.data
    }

    // No data available, fetch fresh
    return this.fetchAndCache(key, fetcher, maxAge)
  }

  /**
   * Force refresh data
   */
  async refresh<T>(key: string, fetcher: () => Promise<T>, maxAge: number = 60000): Promise<T> {
    return this.fetchAndCache(key, fetcher, maxAge)
  }

  /**
   * Invalidate specific cache entry
   */
  invalidate(key: string): void {
    this.cache.delete(key)
  }

  /**
   * Clear entire cache
   */
  clear(): void {
    this.cache.clear()
    this.pendingRequests.clear()
  }

  /**
   * Fetch data and cache it
   */
  private async fetchAndCache<T>(
    key: string,
    fetcher: () => Promise<T>,
    _maxAge: number
  ): Promise<T> {
    // Check if there's already a pending request for this key
    const pending = this.pendingRequests.get(key)
    if (pending) {
      return pending
    }

    // Create new request
    const request = fetcher()
    this.pendingRequests.set(key, request)

    try {
      const data = await request
      this.cache.set(key, {
        data,
        timestamp: Date.now(),
        stale: false,
      })
      return data
    } finally {
      this.pendingRequests.delete(key)
    }
  }

  /**
   * Revalidate in background
   */
  private revalidate<T>(key: string, fetcher: () => Promise<T>, maxAge: number): void {
    // Don't revalidate if there's already a pending request
    if (this.pendingRequests.has(key)) {
      return
    }

    // Mark current entry as stale
    const entry = this.cache.get(key)
    if (entry) {
      entry.stale = true
    }

    // Fetch fresh data in background
    this.fetchAndCache(key, fetcher, maxAge).catch(error => {
      console.warn(`Background revalidation failed for ${key}:`, error)
    })
  }
}

// Export singleton instance
export const apiCache = new APICache()

/**
 * Hook for using cached API calls in components
 */
export function useAPICache() {
  return {
    get: apiCache.get.bind(apiCache),
    refresh: apiCache.refresh.bind(apiCache),
    invalidate: apiCache.invalidate.bind(apiCache),
    clear: apiCache.clear.bind(apiCache),
  }
}