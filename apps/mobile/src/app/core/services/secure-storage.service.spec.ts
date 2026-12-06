import { Capacitor } from '@capacitor/core';
import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';

import { SecureStorageService } from './secure-storage.service';

vi.mock('capacitor-secure-storage-plugin', () => ({
  SecureStoragePlugin: {
    set: vi.fn(),
    get: vi.fn(),
    remove: vi.fn(),
    clear: vi.fn(),
  },
}));

describe('SecureStorageService', () => {
  let service: SecureStorageService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new SecureStorageService();
  });

  it('debe indicar si la plataforma es nativa', () => {
    expect(typeof service.isPlatformNative()).toBe('boolean');
  });

  it('debe guardar un valor correctamente en plataforma nativa', async () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    service = new SecureStorageService();
    (SecureStoragePlugin.set as ReturnType<typeof vi.fn>).mockResolvedValue({ value: true });
    await service.set('test-key', 'test-value');
    expect(SecureStoragePlugin.set).toHaveBeenCalledWith({ key: 'test-key', value: 'test-value' });
  });

  it('debe leer un valor correctamente en plataforma nativa', async () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    service = new SecureStorageService();
    (SecureStoragePlugin.get as ReturnType<typeof vi.fn>).mockResolvedValue({ value: 'stored-value' });
    const result = await service.get('test-key');
    expect(SecureStoragePlugin.get).toHaveBeenCalledWith({ key: 'test-key' });
    expect(result).toBe('stored-value');
  });

  it('debe devolver null si el valor no existe', async () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    service = new SecureStorageService();
    (SecureStoragePlugin.get as ReturnType<typeof vi.fn>).mockResolvedValue({ value: null });
    const result = await service.get('missing-key');
    expect(result).toBeNull();
  });

  it('debe eliminar un valor correctamente', async () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    service = new SecureStorageService();
    (SecureStoragePlugin.remove as ReturnType<typeof vi.fn>).mockResolvedValue({ value: true });
    await service.remove('test-key');
    expect(SecureStoragePlugin.remove).toHaveBeenCalledWith({ key: 'test-key' });
  });

  it('debe limpiar todo el almacenamiento correctamente', async () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    service = new SecureStorageService();
    (SecureStoragePlugin.clear as ReturnType<typeof vi.fn>).mockResolvedValue({ value: true });
    await service.clear();
    expect(SecureStoragePlugin.clear).toHaveBeenCalled();
  });

  it('debe lanzar error al guardar en web', async () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(false);
    service = new SecureStorageService();
    await expect(service.set('key', 'value')).rejects.toThrow(/nativas/);
  });

  it('debe lanzar error al leer en web', async () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(false);
    service = new SecureStorageService();
    await expect(service.get('key')).rejects.toThrow(/nativas/);
  });

  it('debe lanzar error al eliminar en web', async () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(false);
    service = new SecureStorageService();
    await expect(service.remove('key')).rejects.toThrow(/nativas/);
  });

  it('debe lanzar error al limpiar en web', async () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(false);
    service = new SecureStorageService();
    await expect(service.clear()).rejects.toThrow(/nativas/);
  });

  it('debe propagar errores de almacenamiento nativo', async () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    service = new SecureStorageService();
    (SecureStoragePlugin.set as ReturnType<typeof vi.fn>).mockRejectedValue(new Error('Keystore error'));
    await expect(service.set('key', 'value')).rejects.toThrow(/Error guardando/);
  });
});
