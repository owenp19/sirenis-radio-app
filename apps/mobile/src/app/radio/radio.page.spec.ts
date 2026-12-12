import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject } from 'rxjs';

import { environment } from '../../environments/environment';
import { DeviceAuthService } from '../core/auth/device-auth.service';
import type { AuthenticatedUser, ChannelSummary } from '../core/models/device-session.model';
import { LiveKitService } from '../core/services/livekit.service';

import { RadioPage } from './radio.page';

const channel: ChannelSummary = {
  id: 'channel-1',
  name: 'Recepción',
  code: 'dept-recepcion',
  description: 'Canal del departamento de Recepción',
};

const user: AuthenticatedUser = {
  id: 'user-1',
  name: 'Ana Torres',
  employee_code: 'EMP-00001',
  role: 'employee',
  is_active: true,
  department: { id: 'dept-1', name: 'Recepción', code: 'RECEPCION' },
};

async function settle(): Promise<void> {
  await new Promise<void>((resolve) => setTimeout(resolve));
  await new Promise<void>((resolve) => setTimeout(resolve));
}

describe('RadioPage', () => {
  let fixture: ComponentFixture<RadioPage>;
  let httpMock: HttpTestingController;
  let livekit: {
    connectionState: ReturnType<typeof signal<'idle' | 'connecting' | 'connected' | 'reconnecting' | 'disconnected'>>;
    activeSpeakerIdentities: ReturnType<typeof signal<readonly string[]>>;
    e2eeEnabled: ReturnType<typeof signal<boolean>>;
    trackSubscribedObservable: ReturnType<Subject<never>['asObservable']>;
    participantsChangedObservable: ReturnType<Subject<void>['asObservable']>;
    participants: { identity: string; name: string }[];
    hasMicrophone: boolean;
    connectToChannel: ReturnType<typeof vi.fn>;
    publishMicrophone: ReturnType<typeof vi.fn>;
    setMicrophoneEnabled: ReturnType<typeof vi.fn>;
    disconnect: ReturnType<typeof vi.fn>;
    attachAudioToElement: ReturnType<typeof vi.fn>;
  };
  let auth: {
    user: ReturnType<typeof signal<AuthenticatedUser | null>>;
    device: ReturnType<typeof signal<{ id: string; platform: string; name: string } | null>>;
    channels: ReturnType<typeof signal<ChannelSummary[]>>;
    refresh: ReturnType<typeof vi.fn>;
    revokeCurrentDevice: ReturnType<typeof vi.fn>;
    clearSession: ReturnType<typeof vi.fn>;
  };
  let participantsChanged: Subject<void>;

  beforeEach(async () => {
    const trackSubscribed = new Subject<never>();
    participantsChanged = new Subject<void>();

    livekit = {
      connectionState: signal<'idle' | 'connecting' | 'connected' | 'reconnecting' | 'disconnected'>('idle'),
      activeSpeakerIdentities: signal<readonly string[]>([]),
      e2eeEnabled: signal(false),
      trackSubscribedObservable: trackSubscribed.asObservable(),
      participantsChangedObservable: participantsChanged.asObservable(),
      participants: [],
      hasMicrophone: false,
      connectToChannel: vi.fn(async () => {
        livekit.connectionState.set('connected');
      }),
      publishMicrophone: vi.fn(async () => {
        livekit.hasMicrophone = true;
      }),
      setMicrophoneEnabled: vi.fn(async () => undefined),
      disconnect: vi.fn(async () => {
        livekit.connectionState.set('disconnected');
      }),
      attachAudioToElement: vi.fn(),
    };

    auth = {
      user: signal<AuthenticatedUser | null>(user),
      device: signal({ id: 'device-1', platform: 'android', name: 'Sirenis Radio Android' }),
      channels: signal<ChannelSummary[]>([channel]),
      refresh: vi.fn(async () => undefined),
      revokeCurrentDevice: vi.fn(async () => undefined),
      clearSession: vi.fn(async () => undefined),
    };

    await TestBed.configureTestingModule({
      imports: [RadioPage],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: LiveKitService, useValue: livekit },
        { provide: DeviceAuthService, useValue: auth },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RadioPage);
    httpMock = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    await settle();
  });

  afterEach(() => {
    fixture.destroy();
    httpMock.verify();
    TestBed.resetTestingModule();
  });

  it('muestra identidad, canal y participantes reales', async () => {
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('.identity-name')?.textContent).toContain('Ana Torres');
    expect(element.querySelector('.channel-name')?.textContent).toContain('Recepción');
    expect(livekit.connectToChannel).toHaveBeenCalledWith(channel.id);
    expect(livekit.publishMicrophone).toHaveBeenCalled();

    livekit.participants = [{ identity: 'user-2.device-2', name: 'Luis Pérez' }];
    participantsChanged.next();
    fixture.detectChanges();

    const people = element.querySelectorAll('.radio-person');
    expect(people.length).toBe(2);
    expect(people[1]?.textContent).toContain('Luis Pérez');
  });

  it('muestra quién está hablando y corta el PTT al desconectarse', async () => {
    const element = fixture.nativeElement as HTMLElement;

    livekit.participants = [{ identity: 'user-2.device-2', name: 'Luis Pérez' }];
    livekit.activeSpeakerIdentities.set(['user-2.device-2']);
    participantsChanged.next();
    fixture.detectChanges();

    expect(element.querySelector('#radio-speaking')?.textContent).toContain('Luis Pérez está hablando');

    livekit.connectionState.set('disconnected');
    await settle();
    fixture.detectChanges();

    expect(livekit.setMicrophoneEnabled).not.toHaveBeenCalledWith(true);
    expect(element.querySelector('#transmission-status')?.textContent).not.toContain('TRANSMITIENDO');
  });

  it('solicita turno, transmite mientras se mantiene y lo libera al soltar', async () => {
    const element = fixture.nativeElement as HTMLElement;
    const ptt = element.querySelector<HTMLButtonElement>('#ptt-button');

    if (!ptt) {
      throw new Error('No se encontró el botón PTT');
    }

    ptt.dispatchEvent(pointerEvent('pointerdown'));
    await settle();

    const acquire = httpMock.expectOne(`${environment.apiBaseUrl}/api/v1/channels/${channel.id}/transmission`);
    expect(acquire.request.method).toBe('POST');
    acquire.flush({ message: 'Turno concedido.', lease: { holder: 'Ana Torres', expires_at: '2026-12-11T12:00:00Z' } });
    await settle();
    fixture.detectChanges();

    expect(livekit.setMicrophoneEnabled).toHaveBeenCalledWith(true);
    expect(element.querySelector('#transmission-status')?.textContent).toContain('TRANSMITIENDO');

    ptt.dispatchEvent(pointerEvent('pointerup'));
    await settle();

    const release = httpMock.expectOne(`${environment.apiBaseUrl}/api/v1/channels/${channel.id}/transmission`);
    expect(release.request.method).toBe('DELETE');
    release.flush({ message: 'Turno liberado.' });

    expect(livekit.setMicrophoneEnabled).toHaveBeenCalledWith(false);
    expect(element.querySelector('#transmission-status')?.textContent).toContain('MANTENER PARA HABLAR');
  });

  it('cancela el gesto con pointercancel y al perder la captura', async () => {
    const element = fixture.nativeElement as HTMLElement;
    const ptt = element.querySelector<HTMLButtonElement>('#ptt-button');

    if (!ptt) {
      throw new Error('No se encontró el botón PTT');
    }

    ptt.dispatchEvent(pointerEvent('pointerdown'));
    await settle();
    httpMock
      .expectOne(`${environment.apiBaseUrl}/api/v1/channels/${channel.id}/transmission`)
      .flush({ message: 'Turno concedido.', lease: { holder: 'Ana Torres', expires_at: '2026-12-11T12:00:00Z' } });
    await settle();

    ptt.dispatchEvent(pointerEvent('pointercancel'));
    await settle();

    expect(livekit.setMicrophoneEnabled).toHaveBeenCalledWith(false);
    httpMock
      .expectOne(`${environment.apiBaseUrl}/api/v1/channels/${channel.id}/transmission`)
      .flush({ message: 'Turno liberado.' });
    expect(element.querySelector('#transmission-status')?.textContent).toContain('MANTENER PARA HABLAR');
  });

  it('no transmite y avisa si otro compañero tiene el turno', async () => {
    const element = fixture.nativeElement as HTMLElement;
    const ptt = element.querySelector<HTMLButtonElement>('#ptt-button');

    if (!ptt) {
      throw new Error('No se encontró el botón PTT');
    }

    ptt.dispatchEvent(pointerEvent('pointerdown'));
    await settle();

    httpMock
      .expectOne(`${environment.apiBaseUrl}/api/v1/channels/${channel.id}/transmission`)
      .flush(
        { message: 'Luis Pérez está hablando en este canal.', holder: { name: 'Luis Pérez', expires_at: null } },
        { status: 409, statusText: 'Conflict' },
      );
    await settle();
    fixture.detectChanges();

    expect(livekit.setMicrophoneEnabled).not.toHaveBeenCalledWith(true);
    expect(element.querySelector('#radio-speaking')?.textContent).toContain('Luis Pérez está hablando');
  });

  it('abre el selector de canales y los ajustes sin duplicar pantallas', async () => {
    const element = fixture.nativeElement as HTMLElement;

    element.querySelector<HTMLButtonElement>('#channel-button')?.click();
    fixture.detectChanges();
    expect(element.querySelector('#channel-sheet')).not.toBeNull();
    expect(element.querySelector('#channel-sheet')?.textContent).toContain('Canal del departamento de Recepción');

    element.querySelector<HTMLButtonElement>('#channel-sheet .icon-btn')?.click();
    element.querySelector<HTMLButtonElement>('#settings-button')?.click();
    fixture.detectChanges();
    expect(element.textContent).toContain('Verificar dispositivo');
    expect(element.textContent).toContain('Desvincular este dispositivo');
  });
});

function pointerEvent(type: string): Event {
  const event = new MouseEvent(type, { bubbles: true, button: 0 });

  Object.defineProperty(event, 'pointerType', { value: 'touch' });
  Object.defineProperty(event, 'pointerId', { value: 1 });

  return event;
}
