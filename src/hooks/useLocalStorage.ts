import { useState, useEffect, useCallback } from 'react';

const SYNC_EVENT = 'local-storage-sync';

export function useLocalStorage<T>(key: string, initialValue: T) {
  const readValue = useCallback((): T => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? (JSON.parse(item) as T) : initialValue;
    } catch {
      return initialValue;
    }
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const [storedValue, setStoredValue] = useState<T>(readValue);

  const setValue = useCallback(
    (value: T | ((val: T) => T)) => {
      try {
        const current = readValue();
        const valueToStore = value instanceof Function ? value(current) : value;
        window.localStorage.setItem(key, JSON.stringify(valueToStore));
        setStoredValue(valueToStore);
        // Notificar a otras instancias del mismo hook en la misma pestaña
        window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: { key } }));
      } catch {
        // ignorar errores de escritura
      }
    },
    [key, readValue]
  );

  useEffect(() => {
    // Sincronizar cuando otra instancia del mismo key cambia (misma pestaña)
    const handleSync = (e: Event) => {
      const detail = (e as CustomEvent<{ key: string }>).detail;
      if (detail?.key === key) {
        setStoredValue(readValue());
      }
    };

    // Sincronizar entre pestañas distintas
    const handleStorageEvent = (e: StorageEvent) => {
      if (e.key === key) {
        setStoredValue(readValue());
      }
    };

    window.addEventListener(SYNC_EVENT, handleSync);
    window.addEventListener('storage', handleStorageEvent);

    return () => {
      window.removeEventListener(SYNC_EVENT, handleSync);
      window.removeEventListener('storage', handleStorageEvent);
    };
  }, [key, readValue]);

  return [storedValue, setValue] as const;
}
