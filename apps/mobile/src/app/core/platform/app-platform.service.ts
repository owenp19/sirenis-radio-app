import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';

export type NativePlatform = 'android' | 'ios' | 'web';

export interface PlatformAdapter {
  isNative(): boolean;
  nativePlatform(): NativePlatform;
}

/**
 * Adaptador de plataforma.
 *
 * Centraliza la consulta a Capacitor para que los servicios de sesión y
 * almacenamiento seguro sean testeables sin depender del objeto global.
 */
@Injectable({ providedIn: 'root' })
export class AppPlatformService implements PlatformAdapter {
  isNative(): boolean {
    return Capacitor.isNativePlatform();
  }

  nativePlatform(): NativePlatform {
    if (!Capacitor.isNativePlatform()) {
      return 'web';
    }

    return Capacitor.getPlatform() === 'ios' ? 'ios' : 'android';
  }
}
