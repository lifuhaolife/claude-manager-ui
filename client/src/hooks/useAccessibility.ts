import { useEffect, useCallback } from 'react'

/**
 * Custom hook for keyboard navigation and shortcuts
 */
export function useKeyboardNavigation() {
  // Handle keyboard shortcuts
  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    // Skip if user is typing in an input or textarea
    const target = event.target as HTMLElement
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
      return
    }

    // Cmd/Ctrl + K: Open search palette
    if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
      event.preventDefault()
      const searchButton = document.querySelector('[data-search-trigger]') as HTMLButtonElement
      if (searchButton) {
        searchButton.click()
      }
      return
    }

    // Escape: Close dialogs/modals
    if (event.key === 'Escape') {
      const closeButton = document.querySelector('[data-dialog-close]') as HTMLButtonElement
      if (closeButton) {
        closeButton.click()
      }
      return
    }

    // Number keys 1-8: Navigate to pages
    const num = parseInt(event.key)
    if (num >= 1 && num <= 8) {
      const navItems = document.querySelectorAll('nav a[role="menuitem"]')
      const targetItem = navItems[num - 1] as HTMLAnchorElement
      if (targetItem) {
        event.preventDefault()
        targetItem.click()
        targetItem.focus()
      }
      return
    }

    // Arrow keys for list navigation
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      const focusableElements = document.querySelectorAll(
        'button:not([disabled]), a:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
      const focusableArray = Array.from(focusableElements) as HTMLElement[]
      const currentIndex = focusableArray.indexOf(document.activeElement as HTMLElement)

      if (currentIndex >= 0) {
        event.preventDefault()
        const nextIndex = event.key === 'ArrowDown'
          ? (currentIndex + 1) % focusableArray.length
          : (currentIndex - 1 + focusableArray.length) % focusableArray.length
        focusableArray[nextIndex]?.focus()
      }
      return
    }

    // Home: Go to first item
    if (event.key === 'Home') {
      const firstNavItem = document.querySelector('nav a:first-child') as HTMLAnchorElement
      if (firstNavItem) {
        event.preventDefault()
        firstNavItem.focus()
      }
      return
    }

    // End: Go to last item
    if (event.key === 'End') {
      const navItems = document.querySelectorAll('nav a')
      const lastNavItem = navItems[navItems.length - 1] as HTMLAnchorElement
      if (lastNavItem) {
        event.preventDefault()
        lastNavItem.focus()
      }
      return
    }
  }, [])

  // Set up global keyboard event listener
  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])

  return null
}

/**
 * Hook for managing focus trap within a dialog/modal
 */
export function useFocusTrap(isOpen: boolean, containerRef: React.RefObject<HTMLElement>) {
  useEffect(() => {
    if (!isOpen || !containerRef.current) return

    const container = containerRef.current
    const focusableElements = container.querySelectorAll(
      'button:not([disabled]), a:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
    const firstElement = focusableElements[0] as HTMLElement
    const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement

    // Focus first element when dialog opens
    firstElement?.focus()

    const handleTabKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return

      if (e.shiftKey) {
        // Shift + Tab
        if (document.activeElement === firstElement) {
          e.preventDefault()
          lastElement?.focus()
        }
      } else {
        // Tab
        if (document.activeElement === lastElement) {
          e.preventDefault()
          firstElement?.focus()
        }
      }
    }

    container.addEventListener('keydown', handleTabKey)
    return () => container.removeEventListener('keydown', handleTabKey)
  }, [isOpen, containerRef])
}

/**
 * Hook for announcing dynamic content to screen readers
 */
export function useAnnouncer() {
  const announce = useCallback((message: string, priority: 'polite' | 'assertive' = 'polite') => {
    const announcer = document.createElement('div')
    announcer.setAttribute('aria-live', priority)
    announcer.setAttribute('aria-atomic', 'true')
    announcer.setAttribute('class', 'sr-only')
    announcer.textContent = message

    document.body.appendChild(announcer)

    setTimeout(() => {
      document.body.removeChild(announcer)
    }, 1000)
  }, [])

  return announce
}

/**
 * Hook for managing skip links
 */
export function useSkipLink() {
  useEffect(() => {
    // Create skip link if it doesn't exist
    let skipLink = document.getElementById('skip-link') as HTMLAnchorElement

    if (!skipLink) {
      skipLink = document.createElement('a')
      skipLink.id = 'skip-link'
      skipLink.href = '#main-content'
      skipLink.textContent = 'Skip to main content'
      skipLink.className = 'sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-white focus:rounded-lg'
      document.body.insertBefore(skipLink, document.body.firstChild)
    }

    return () => {
      if (skipLink && skipLink.parentNode) {
        skipLink.parentNode.removeChild(skipLink)
      }
    }
  }, [])
}