import { Injectable } from '@angular/core';

interface QuickLink {
  path: string;
}

@Injectable({ providedIn: 'root' })
export class QuickLinkUsageService {
  private readonly storagePrefix = 'policalum:quick-link-usage:v1';

  recordVisit(userId: string, path: string): void {
    const key = this.storageKey(userId, path);
    const count = this.readCount(key);
    const nextCount = count === Number.MAX_SAFE_INTEGER ? count : count + 1;
    localStorage.setItem(key, String(nextCount));
  }

  orderLinks<T extends QuickLink>(links: readonly T[], userId: string | null): T[] {
    return links
      .map((link, index) => ({
        link,
        index,
        count: userId ? this.readCount(this.storageKey(userId, link.path)) : 0,
      }))
      .sort((left, right) => right.count - left.count || left.index - right.index)
      .map(({ link }) => link);
  }

  private readCount(key: string): number {
    const stored = localStorage.getItem(key);
    if (stored === null) return 0;

    const count = Number(stored);
    return Number.isSafeInteger(count) && count >= 0 ? count : 0;
  }

  private storageKey(userId: string, path: string): string {
    return `${this.storagePrefix}:${encodeURIComponent(userId)}:${encodeURIComponent(path)}`;
  }
}
