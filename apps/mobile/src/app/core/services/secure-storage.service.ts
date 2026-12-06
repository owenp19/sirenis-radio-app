import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';

/**
 * Servicio de almacenamiento seguro nativo.
 *
 * Reglas críticas:
 * - Solo permite almacenamiento en plataformas nativas (Android Keystore / iOS Keychain).
 * - Rechaza operaciones sensibles en navegador web.
 * - Nunca usa LocalStorage ni Preferences para secretos/tokens.
 * - Nunca imprime secretos en consola.
 * - No almacena API_SECRET de LiveKit en el dispositivo.
 */
@Injectable({ providedIn: 'root' })
export class SecureStorageService {
  private readonly isNative: boolean;

  constructor() {
    this.isNative = Capacitor.isNativePlatform();
  }

  /**
   * Almacena un valor cifrado de forma nativa.
   * Lanza error si se ejecuta en web.
   */
  async set(key: string, value: string): Promise<void> {
    if (!this.isNative) {
      throw new Error('SecureStorage solo está disponible en plataformas nativas (Android/iOS).');
    }

    try {
      await SecureStoragePlugin.set({ key, value });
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
      throw new Error('SecureStorage solo está disponible en plataformas nativas (Android/iOS).');
    }

    try {
      const result = await SecureStoragePlugin.get({ key });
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
      throw new Error('SecureStorage solo está disponible en plataformas nativas (Android/iOS).');
    }

    try {
      await SecureStoragePlugin.remove({ key });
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
      throw new Error('SecureStorage solo está disponible en plataformas nativas (Android/iOS).');
    }

    try {
      await SecureStoragePlugin.clear();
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
