import { Injectable, InjectionToken, inject } from '@angular/core';
import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';
import type { SecureStoragePluginPlugin } from 'capacitor-secure-storage-plugin';

import { AppPlatformService } from '../platform/app-platform.service';

/**
 * Contrato mÃ­nimo del plugin nativo que usa el servicio.
 * Se expone como token para poder sustituirlo en pruebas sin tocar el plugin real.
 */
export type SecureStorageDriver = Pick<SecureStoragePluginPlugin, 'get' | 'set' | 'remove' | 'clear'>;

export const SECURE_STORAGE_DRIVER = new InjectionToken<SecureStorageDriver>('SecureStorageDriver', {
  providedIn: 'root',
  factory: (): SecureStorageDriver => ({
    get: (options) => SecureStoragePlugin.get(options),
    set: (options) => SecureStoragePlugin.set(options),
    remove: (options) => SecureStoragePlugin.remove(options),
    clear: () => SecureStoragePlugin.clear(),
  }),
});

/**
 * Servicio de almacenamiento seguro nativo.
 *
 * Reglas crÃ­ticas:
 * - Solo permite almacenamiento en plataformas nativas (Android Keystore / iOS Keychain).
 * - Rechaza operaciones sensibles en navegador web.
 * - Nunca usa LocalStorage ni Preferences para secretos/tokens.
 * - Nunca imprime secretos en consola.
 * - No almacena API_SECRET de LiveKit en el dispositivo.
 */
@Injectable({ providedIn: 'root' })
export class SecureStorageService {
  private readonly platform = inject(AppPlatformService);
  private readonly driver = inject(SECURE_STORAGE_DRIVER);
  private readonly isNative = this.platform.isNative();

  /**
   * Almacena un valor cifrado de forma nativa.
   * Lanza error si se ejecuta en web.
   */
  async set(key: string, value: string): Promise<void> {
    if (!this.isNative) {
      throw new Error('SecureStorage solo estÃ¡ disponible en plataformas nativas (Android/iOS).');
    }

    try {
      await this.driver.set({ key, value });
    } catch (error) {
      throw new Error(
        `Error guardando en almacenamiento seguro: ${error instanceof Error ? error.message : String(error)}`,
        { cause: error },
      );
    }
  }

  /**
   * Recupera un valor cifrado almacenado de forma nativa.
   * Lanza error si se ejecuta en web.
   */
  async get(key: string): Promise<string | null> {
    if (!this.isNative) {
      throw new Error('SecureStorage solo estÃ¡ disponible en plataformas nativas (Android/iOS).');
    }

    try {
      const result = await this.driver.get({ key });
      return result.value ?? null;
    } catch (error) {
      throw new Error(
        `Error leyendo del almacenamiento seguro: ${error instanceof Error ? error.message : String(error)}`,
        { cause: error },
      );
    }
  }

  /**
   * Elimina un valor almacenado de forma nativa.
   * Lanza error si se ejecuta en web.
   */
  async remove(key: string): Promise<void> {
    if (!this.isNative) {
      throw new Error('SecureStorage solo estÃ¡ disponible en plataformas nativas (Android/iOS).');
    }

    try {
      await this.driver.remove({ key });
    } catch (error) {
      throw new Error(
        `Error eliminando del almacenamiento seguro: ${error instanceof Error ? error.message : String(error)}`,
        { cause: error },
      );
    }
  }

  /**
   * Limpia todo el almacenamiento seguro nativo.
   * Lanza error si se ejecuta en web.
   */
  async clear(): Promise<void> {
    if (!this.isNative) {
      throw new Error('SecureStorage solo estÃ¡ disponible en plataformas nativas (Android/iOS).');
    }

    try {
      await this.driver.clear();
    } catch (error) {
      throw new Error(
        `Error limpiando el almacenamiento seguro: ${error instanceof Error ? error.message : String(error)}`,
        { cause: error },
      );
    }
  }

  /**
   * Indica si la plataforma actual es nativa.
   */
  isPlatformNative(): boolean {
    return this.isNative;
  }
}
