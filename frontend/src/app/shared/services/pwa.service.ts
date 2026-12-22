import { Injectable, signal } from '@angular/core';

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

@Injectable({ providedIn: 'root' })
export class PwaService {
  readonly canInstall = signal(false);
  readonly installed = signal(this.isStandalone());
  readonly updateAvailable = signal(false);

  private installPrompt: InstallPromptEvent | null = null;
  private registration: ServiceWorkerRegistration | null = null;
  private updateRequested = false;

  constructor() {
    window.addEventListener('beforeinstallprompt', this.onInstallPrompt);
    window.addEventListener('appinstalled', this.onInstalled);
    void this.watchUpdates();
  }

  async install(): Promise<void> {
    const event = this.installPrompt;
    if (!event) return;
    this.installPrompt = null;
    this.canInstall.set(false);
    await event.prompt();
    const choice = await event.userChoice;
    if (choice.outcome === 'accepted') this.installed.set(true);
  }

  activateUpdate(): void {
    const waiting = this.registration?.waiting;
    if (!waiting || !navigator.onLine) return;
    this.updateRequested = true;
    waiting.postMessage({ type: 'SKIP_WAITING' });
  }

  private readonly onInstallPrompt = (event: Event): void => {
    event.preventDefault();
    this.installPrompt = event as InstallPromptEvent;
    this.canInstall.set(true);
  };

  private readonly onInstalled = (): void => {
    this.installPrompt = null;
    this.installed.set(true);
    this.canInstall.set(false);
  };

  private async watchUpdates(): Promise<void> {
    if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
    const registration = await navigator.serviceWorker.ready;
    this.registration = registration;
    this.updateAvailable.set(Boolean(registration.waiting));
    registration.addEventListener('updatefound', () => {
      const worker = registration.installing;
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) {
          this.updateAvailable.set(true);
        }
      });
    });
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (this.updateRequested && navigator.onLine) {
        window.location.reload();
        return;
      }
      this.updateRequested = false;
      this.updateAvailable.set(Boolean(registration.waiting));
    });
  }

  private isStandalone(): boolean {
    return Boolean(window.matchMedia?.('(display-mode: standalone)').matches)
      || Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
  }
}
