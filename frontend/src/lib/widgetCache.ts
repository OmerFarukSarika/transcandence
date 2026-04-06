interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

class WidgetCache {
  private cache: Record<string, CacheEntry<any>> = {};
  private readonly TTL = 60 * 1000;

  set<T>(key: string, data: T): void {
    this.cache[key] = {
      data,
      timestamp: Date.now()
    };
  }

  get<T>(key: string): T | null {
    const entry = this.cache[key];
    if (!entry) return null;

    const isExpired = Date.now() - entry.timestamp > this.TTL;
    if (isExpired) {
      delete this.cache[key];
      return null;
    }

    return entry.data as T;
  }

  invalidate(key: string): void {
    delete this.cache[key];
  }

  clear(): void {
    this.cache = {};
  }
}

export const widgetCache = new WidgetCache();
