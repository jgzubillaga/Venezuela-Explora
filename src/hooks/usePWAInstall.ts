import { useCallback, useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const STORAGE_DISMISS_INSTALL = 'amano_pwa_install_dismissed_v1';

let deferredPromptGlobal: BeforeInstallPromptEvent | null = null;
let isInstalledGlobal = false;
let initializedListeners = false;
const subscribers = new Set<() => void>();

function notifySubscribers() {
  subscribers.forEach((cb) => cb());
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function initGlobalPWAListeners() {
  if (initializedListeners || typeof window === 'undefined') return;
  initializedListeners = true;
  isInstalledGlobal = detectStandalone();

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    deferredPromptGlobal = e as BeforeInstallPromptEvent;
    notifySubscribers();
  });

  window.addEventListener('appinstalled', () => {
    isInstalledGlobal = true;
    deferredPromptGlobal = null;
    notifySubscribers();
  });
}

initGlobalPWAListeners();

export function usePWAInstall() {
  const [, setTick] = useState(0);
  const [isIOS] = useState(() => {
    if (typeof window === 'undefined') return false;
    return /iphone|ipad|ipod/.test(window.navigator.userAgent.toLowerCase());
  });
  const [isBannerDismissed, setIsBannerDismissed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.sessionStorage.getItem(STORAGE_DISMISS_INSTALL) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    initGlobalPWAListeners();
    const forceUpdate = () => setTick((t) => t + 1);
    subscribers.add(forceUpdate);
    return () => {
      subscribers.delete(forceUpdate);
    };
  }, []);

  const install = useCallback(async () => {
    if (!deferredPromptGlobal) return false;
    await deferredPromptGlobal.prompt();
    const { outcome } = await deferredPromptGlobal.userChoice;
    if (outcome === 'accepted') {
      isInstalledGlobal = true;
      deferredPromptGlobal = null;
      notifySubscribers();
      return true;
    }
    return false;
  }, []);

  const dismissBanner = useCallback(() => {
    setIsBannerDismissed(true);
    try {
      window.sessionStorage.setItem(STORAGE_DISMISS_INSTALL, '1');
    } catch {
      // ignorar
    }
  }, []);

  return {
    isInstallable: !!deferredPromptGlobal,
    isInstalled: isInstalledGlobal,
    isIOS,
    isBannerDismissed,
    install,
    dismissBanner,
  };
}
