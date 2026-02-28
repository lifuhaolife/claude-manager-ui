import { useEffect } from 'react';
import { useStore } from '../store/useStore';

export function useKeyboard() {
  const { setSearchOpen, isDetailOpen, setDetailOpen } = useStore();

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Cmd/Ctrl + K: Open search
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }

      // Escape: close modals/panels
      if (e.key === 'Escape') {
        if (isDetailOpen) {
          setDetailOpen(false);
        } else {
          setSearchOpen(false);
        }
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isDetailOpen, setDetailOpen, setSearchOpen]);
}
