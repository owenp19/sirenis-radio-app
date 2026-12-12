import { TestBed } from '@angular/core/testing';

import type { PlatformAdapter } from '../platform/app-platform.service';
import { AppPlatformService } from '../platform/app-platform.service';

import { SECURE_STORAGE_DRIVER, SecureStorageService } from './secure-storage.service';

function createDriver() {
  return {
    get: vi.fn(),
    set: vi.fn(),
    remove: vi.fn(),
    clear: vi.fn(),
  };
}

function createPlatform(isNative: boolean): PlatformAdapter {
  return {
    isNative: () => isNative,
    nativePlatform: () => (isNative ? 'android' : 'web'),
  };
}

describe('SecureStorageService', () => {
  let driver: ReturnType<typeof createDriver>;
  let service: SecureStorageService;

  function createService(isNative: boolean): SecureStorageService {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        { provide: AppPlatformService, useValue: createPlatform(isNative) },
        { provide: SECURE_STORAGE_DRIVER, useValue: driver },
      ],
    });

    return TestBed.inject(SecureStorageService);
  }

  beforeEach(() => {
    driver = createDriver();
    service = createService(true);
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('debe indicar si la plataforma es nativa', () => {
    expect(service.isPlatformNative()).toBe(true);
    expect(createService(false).isPlatformNative()).toBe(false);
  });

  it('debe guardar un valor correctamente en plataforma nativa', async () => {
    driver.set.mockResolvedValue({ value: true });

    await service.set('test-key', 'test-value');

    expect(driver.set).toHaveBeenCalledWith({ key: 'test-key', value: 'test-value' });
  });

  it('debe leer un valor correctamente en plataforma nativa', async () => {
    driver.get.mockResolvedValue({ value: 'stored-value' });

    const result = await service.get('test-key');

    expect(driver.get).toHaveBeenCalledWith({ key: 'test-key' });
    expect(result).toBe('stored-value');
  });

  it('debe devolver null si el valor no existe', async () => {
    driver.get.mockResolvedValue({ value: null });

    await expect(service.get('missing-key')).resolves.toBeNull();
  });

  it('debe eliminar un valor correctamente', async () => {
    driver.remove.mockResolvedValue({ value: true });

    await service.remove('test-key');

    expect(driver.remove).toHaveBeenCalledWith({ key: 'test-key' });
  });

  it('debe limpiar todo el almacenamiento correctamente', async () => {
    driver.clear.mockResolvedValue({ value: true });

    await service.clear();

    expect(driver.clear).toHaveBeenCalled();
  });

  it('debe rechazar todas las operaciones en web', async () => {
    const webService = createService(false);

    await expect(webService.set('key', 'value')).rejects.toThrow(/nativas/);
    await expect(webService.get('key')).rejects.toThrow(/nativas/);
    await expect(webService.remove('key')).rejects.toThrow(/nativas/);
    await expect(webService.clear()).rejects.toThrow(/nativas/);
  });

  it('debe propagar errores de almacenamiento nativo', async () => {
    driver.set.mockRejectedValue(new Error('Keystore error'));

    await expect(service.set('key', 'value')).rejects.toThrow(/Error guardando/);
  });
});
