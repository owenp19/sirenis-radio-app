import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import type { OnDestroy, OnInit } from '@angular/core';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';
import type { RemoteAudioTrack, RemoteParticipant } from 'livekit-client';
import { Subscription, firstValueFrom } from 'rxjs';

import { environment } from '../../environments/environment';
import { DeviceAuthService, isUnauthorizedError } from '../core/auth/device-auth.service';
import type {
  ChannelSummary,
  TransmissionConflictResponse,
  TransmissionLeaseResponse,
} from '../core/models/device-session.model';
import { LiveKitService } from '../core/services/livekit.service';
import { AppIconComponent } from '../shared/ui/app-icon';

interface ParticipantView {
  identity: string;
  name: string;
  initials: string;
  isSelf: boolean;
  isSpeaking: boolean;
}

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter((part) => part.length > 0)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

@Component({
  selector: 'app-radio',
  templateUrl: 'radio.page.html',
  styleUrls: ['radio.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonContent, AppIconComponent],
})
export class RadioPage implements OnInit, OnDestroy {
  private readonly auth = inject(DeviceAuthService);
  private readonly router = inject(Router);
  private readonly livekit = inject(LiveKitService);
  private readonly http = inject(HttpClient);

  private readonly subscriptions = new Subscription();
  private readonly audioElements = new Map<string, HTMLAudioElement>();
  private readonly audioAnalysers = new Map<
    string,
    { source: MediaStreamAudioSourceNode; analyser: AnalyserNode; data: Float32Array<ArrayBuffer>; active: boolean }
  >();
  private readonly localSpeakers = signal<ReadonlySet<string>>(new Set());
  private audioContext: AudioContext | null = null;
  private speakerTimer: number | null = null;
  private leaseChannelId: string | null = null;
  private renewTimer: number | null = null;
  private renewing = false;
  private pressHeld = false;
  private wantsConnection = false;
  private connectedOnce = false;
  private reconnectAttempts = 0;
  private reconnectTimer: number | null = null;

  protected readonly user = this.auth.user;
  protected readonly device = this.auth.device;
  protected readonly channels = this.auth.channels;

  protected readonly firstName = computed(() => this.user()?.name.split(' ')[0] ?? '');
  protected readonly departmentName = computed(() => this.user()?.department?.name ?? 'Sirenis Radio');
  protected readonly initials = computed(() => initialsOf(this.user()?.name ?? 'Sirenis Radio'));

  protected readonly selectedChannel = signal<ChannelSummary | null>(null);
  protected readonly connection = this.livekit.connectionState.asReadonly();
  protected readonly e2eeEnabled = this.livekit.e2eeEnabled.asReadonly();
  protected readonly participants = signal<ParticipantView[]>([]);

  protected readonly transmitting = signal(false);
  protected readonly acquiring = signal(false);
  protected readonly channelNotice = signal<string | null>(null);
  protected readonly microphoneError = signal<string | null>(null);
  protected readonly connectionError = signal<string | null>(null);
  protected readonly serviceError = signal<string | null>(null);

  protected readonly channelMenuOpen = signal(false);
  protected readonly settingsOpen = signal(false);
  protected readonly confirmingUnlink = signal(false);
  protected readonly verifying = signal(false);
  protected readonly revoking = signal(false);

  protected readonly canTransmit = computed(() => this.connection() === 'connected');
  protected readonly connectionLabel = computed(() => {
    switch (this.connection()) {
      case 'connected':
        return 'En línea';
      case 'connecting':
        return 'Conectando';
      case 'reconnecting':
        return 'Reconectando';
      case 'disconnected':
        return 'Sin conexión';
      default:
        return 'Inactivo';
    }
  });

  protected readonly people = computed<ParticipantView[]>(() => {
    const self: ParticipantView = {
      identity: 'self',
      name: this.firstName() || 'Tú',
      initials: this.initials() || 'SR',
      isSelf: true,
      isSpeaking: this.transmitting(),
    };

    return [self, ...this.participants()];
  });

  protected readonly peerCount = computed(() => this.people().length);
  protected readonly activeRemoteSpeaker = computed(
    () => this.participants().find((participant) => participant.isSpeaking)?.name ?? null,
  );

  constructor() {
    this.subscriptions.add(
      this.livekit.trackSubscribedObservable.subscribe(({ participant, track }) => {
        this.attachRemoteAudio(participant, track);
      }),
    );
    this.subscriptions.add(
      this.livekit.participantsChangedObservable.subscribe(() => {
        this.refreshParticipants();
      }),
    );

    toObservable(this.livekit.connectionState)
      .pipe(takeUntilDestroyed())
      .subscribe((state) => {
        if (state !== 'connected') {
          this.stopTransmission();
        }

        if (state === 'connected') {
          this.connectedOnce = true;
          this.reconnectAttempts = 0;
          this.clearReconnectTimer();

          return;
        }

        if (state === 'disconnected' && this.wantsConnection && this.connectedOnce) {
          this.scheduleReconnect();
        }
      });

    window.addEventListener('blur', this.onWindowLeave);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    window.addEventListener('pagehide', this.onWindowLeave);
  }

  async ngOnInit(): Promise<void> {
    if (!this.auth.user() || this.auth.channels().length === 0) {
      try {
        await this.auth.refresh();
      } catch (error) {
        if (isUnauthorizedError(error)) {
          await this.leaveToActivation();

          return;
        }

        this.serviceError.set('No pudimos verificar tu dispositivo. Revisa tu conexión.');
      }
    }

    const channel = this.auth.channels()[0];

    if (!channel) {
      this.connectionError.set('No tienes un canal asignado. Contacta a tu supervisor.');

      return;
    }

    this.selectedChannel.set(channel);
    this.wantsConnection = true;
    await this.connectToChannel(channel);
  }

  ngOnDestroy(): void {
    this.teardown();
  }

  protected async retryConnection(): Promise<void> {
    const channel = this.selectedChannel();

    if (channel) {
      this.wantsConnection = true;
      this.reconnectAttempts = 0;
      this.clearReconnectTimer();
      await this.connectToChannel(channel);
    }
  }

  protected onPointerDown(event: PointerEvent): void {
    if (event.pointerType === 'mouse' && event.button !== 0) {
      return;
    }

    event.preventDefault();

    // El gesto del usuario también reanuda el análisis de voz si el navegador
    // suspendió el AudioContext (política de reproducción móvil).
    void this.audioContext?.resume().catch(() => undefined);

    const target = event.currentTarget as HTMLElement | null;

    try {
      target?.setPointerCapture(event.pointerId);
    } catch {
      // La captura es una mejora: pointerup/cancel siguen cortando el audio.
    }

    void this.startTransmission();
  }

  protected onPointerUp(): void {
    this.stopTransmission();
  }

  protected onKeyDown(event: KeyboardEvent): void {
    if (event.code !== 'Space' && event.code !== 'Enter') {
      return;
    }

    event.preventDefault();

    if (!event.repeat) {
      void this.audioContext?.resume().catch(() => undefined);
      void this.startTransmission();
    }
  }

  protected onKeyUp(event: KeyboardEvent): void {
    if (event.code === 'Space' || event.code === 'Enter') {
      event.preventDefault();
      this.stopTransmission();
    }
  }

  protected stopTransmission(): void {
    this.pressHeld = false;
    this.stopLeaseRenewal();
    this.transmitting.set(false);

    if (this.livekit.hasMicrophone) {
      void this.livekit.setMicrophoneEnabled(false).catch(() => undefined);
    }

    if (this.leaseChannelId !== null) {
      this.releaseLease(this.leaseChannelId);
    }
  }

  protected async prepareMicrophone(): Promise<void> {
    if (this.livekit.hasMicrophone) {
      this.microphoneError.set(null);

      return;
    }

    try {
      await this.livekit.publishMicrophone();
      this.microphoneError.set(null);
    } catch (error) {
      this.microphoneError.set(this.describeMicrophoneError(error));
    }
  }

  protected async selectChannel(channel: ChannelSummary): Promise<void> {
    this.channelMenuOpen.set(false);

    if (channel.id === this.selectedChannel()?.id) {
      return;
    }

    this.stopTransmission();
    this.selectedChannel.set(channel);
    this.participants.set([]);
    this.clearRemoteAudio();
    await this.connectToChannel(channel);
  }

  protected async verifySession(): Promise<void> {
    if (this.verifying()) {
      return;
    }

    this.verifying.set(true);
    this.serviceError.set(null);

    try {
      await this.auth.refresh();
    } catch (error) {
      if (isUnauthorizedError(error)) {
        await this.leaveToActivation();

        return;
      }

      this.serviceError.set('No pudimos verificar tu dispositivo. Revisa tu conexión.');
    } finally {
      this.verifying.set(false);
    }
  }

  protected async revokeDevice(): Promise<void> {
    if (this.revoking()) {
      return;
    }

    this.revoking.set(true);
    this.wantsConnection = false;
    this.clearReconnectTimer();
    this.stopTransmission();
    await this.livekit.disconnect().catch(() => undefined);

    try {
      await this.auth.revokeCurrentDevice();
      await this.leaveToActivation();
    } catch (error) {
      if (isUnauthorizedError(error)) {
        await this.auth.clearSession();
        await this.leaveToActivation();

        return;
      }

      this.serviceError.set('No se pudo desvincular el dispositivo. Inténtalo de nuevo.');
      this.confirmingUnlink.set(false);
    } finally {
      this.revoking.set(false);
    }
  }

  private async startTransmission(): Promise<void> {
    const channel = this.selectedChannel();

    if (channel === null || !this.canTransmit() || this.pressHeld || this.transmitting()) {
      return;
    }

    this.pressHeld = true;
    this.acquiring.set(true);
    this.channelNotice.set(null);
    this.microphoneError.set(null);

    try {
      await firstValueFrom(
        this.http.post<TransmissionLeaseResponse>(
          `${environment.apiBaseUrl}/api/v1/channels/${encodeURIComponent(channel.id)}/transmission`,
          {},
        ),
      );

      this.leaseChannelId = channel.id;

      if (!this.pressHeld) {
        this.releaseLease(channel.id);

        return;
      }

      if (!this.livekit.hasMicrophone) {
        await this.prepareMicrophone();
      }

      if (!this.livekit.hasMicrophone) {
        this.releaseLease(channel.id);

        return;
      }

      if (!this.pressHeld) {
        this.stopTransmission();

        return;
      }

      await this.livekit.setMicrophoneEnabled(true);

      if (!this.pressHeld) {
        this.stopTransmission();

        return;
      }

      this.transmitting.set(true);
      this.startLeaseRenewal(channel.id);
    } catch (error) {
      this.pressHeld = false;

      // Si el fallo ocurre después de obtener el turno, se libera de inmediato:
      // el canal no debe quedar bloqueado por un micrófono que no llegó a abrirse.
      if (this.leaseChannelId !== null) {
        this.releaseLease(this.leaseChannelId);
      }

      if (error instanceof HttpErrorResponse && error.status === 409) {
        const conflict = error.error as TransmissionConflictResponse | null;
        this.channelNotice.set(conflict?.message ?? 'Otro compañero está hablando en este canal.');
      } else {
        this.connectionError.set('No se pudo obtener el turno de voz. Revisa tu conexión.');
      }
    } finally {
      this.acquiring.set(false);
    }
  }

  private async connectToChannel(channel: ChannelSummary): Promise<void> {
    this.clearReconnectTimer();
    this.connectionError.set(null);
    this.channelNotice.set(null);
    this.microphoneError.set(null);

    try {
      await this.livekit.connectToChannel(channel.id);
      await this.prepareMicrophone();
    } catch (error) {
      if (error instanceof HttpErrorResponse && (error.status === 401 || error.status === 403)) {
        await this.leaveToActivation();

        return;
      }

      this.connectionError.set(this.describeConnectionError(error));
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer !== null) {
      return;
    }

    if (this.reconnectAttempts >= 3) {
      this.connectionError.set('Se perdió la conexión con el canal. Pulsa reintentar.');

      return;
    }

    this.reconnectAttempts += 1;
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;

      const channel = this.selectedChannel();

      if (channel !== null && this.wantsConnection) {
        void this.connectToChannel(channel);
      }
    }, 2500);
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private startLeaseRenewal(channelId: string): void {
    this.stopLeaseRenewal();
    this.renewTimer = window.setInterval(() => {
      void this.renewLease(channelId);
    }, 8000);
  }

  private stopLeaseRenewal(): void {
    if (this.renewTimer !== null) {
      window.clearInterval(this.renewTimer);
      this.renewTimer = null;
    }
  }

  private async renewLease(channelId: string): Promise<void> {
    if (this.renewing || !this.pressHeld) {
      return;
    }

    this.renewing = true;

    try {
      await firstValueFrom(
        this.http.post<TransmissionLeaseResponse>(
          `${environment.apiBaseUrl}/api/v1/channels/${encodeURIComponent(channelId)}/transmission`,
          {},
        ),
      );
    } catch (error) {
      this.stopTransmission();

      const conflict = error instanceof HttpErrorResponse ? (error.error as TransmissionConflictResponse | null) : null;
      this.channelNotice.set(conflict?.message ?? 'Se perdió el turno de voz. Vuelve a intentarlo.');
    } finally {
      this.renewing = false;
    }
  }

  private releaseLease(channelId: string): void {
    this.leaseChannelId = null;
    void firstValueFrom(
      this.http.delete(`${environment.apiBaseUrl}/api/v1/channels/${encodeURIComponent(channelId)}/transmission`),
    ).catch(() => undefined);
  }

  private attachRemoteAudio(participant: RemoteParticipant, track: RemoteAudioTrack): void {
    let element = this.audioElements.get(participant.identity);

    if (!element) {
      element = document.createElement('audio');
      element.autoplay = true;
      element.setAttribute('playsinline', 'true');
      element.dataset['participant'] = participant.identity;
      document.body.appendChild(element);
      this.audioElements.set(participant.identity, element);
    }

    this.livekit.attachAudioToElement(track, element);
    void element.play().catch(() => undefined);
    this.trackAudioLevel(participant.identity, element);
    this.refreshParticipants();
  }

  private refreshParticipants(): void {
    const speakers = new Set(this.livekit.activeSpeakerIdentities());
    for (const identity of this.localSpeakers()) {
      speakers.add(identity);
    }
    const remote = this.livekit.participants.map((participant): ParticipantView => {
      const displayName = participant.name?.trim() || 'Compañero';

      return {
        identity: participant.identity,
        name: displayName,
        initials: initialsOf(displayName),
        isSelf: false,
        isSpeaking: speakers.has(participant.identity),
      };
    });

    this.participants.set(remote);

    const activeIdentities = new Set(remote.map((participant) => participant.identity));

    for (const [identity, element] of this.audioElements) {
      if (!activeIdentities.has(identity)) {
        this.stopAudioLevel(identity);
        element.remove();
        this.audioElements.delete(identity);
      }
    }
  }

  private clearRemoteAudio(): void {
    for (const identity of this.audioElements.keys()) {
      this.stopAudioLevel(identity);
    }

    for (const element of this.audioElements.values()) {
      element.remove();
    }

    this.audioElements.clear();
    this.stopSpeakerPolling();
    this.localSpeakers.set(new Set());

    if (this.audioContext) {
      void this.audioContext.close().catch(() => undefined);
      this.audioContext = null;
    }
  }

  /**
   * Detecta localmente quién habla analizando el audio remoto ya descifrado.
   * LiveKit puede no emitir cambios de hablante con E2EE, así que esta medición
   * complementa la señal del servidor sin enviar audio a ningún otro sitio.
   */
  private trackAudioLevel(identity: string, element: HTMLAudioElement): void {
    if (this.audioAnalysers.has(identity)) {
      return;
    }

    const stream = element.srcObject;

    if (!(stream instanceof MediaStream)) {
      return;
    }

    const context = this.ensureAudioContext();

    if (!context) {
      return;
    }

    try {
      const source = context.createMediaStreamSource(stream);
      const analyser = context.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);
      this.audioAnalysers.set(identity, {
        source,
        analyser,
        data: new Float32Array(analyser.fftSize),
        active: false,
      });
    } catch {
      return;
    }

    this.speakerTimer ??= window.setInterval(() => this.pollAudioLevels(), 200);
  }

  private pollAudioLevels(): void {
    if (this.audioAnalysers.size === 0) {
      this.stopSpeakerPolling();

      return;
    }

    const speaking = new Set<string>();
    let changed = false;

    for (const [identity, entry] of this.audioAnalysers) {
      entry.analyser.getFloatTimeDomainData(entry.data);

      let sum = 0;

      for (const sample of entry.data) {
        sum += sample * sample;
      }

      const speakingNow = Math.sqrt(sum / entry.data.length) > 0.012;

      if (speakingNow) {
        speaking.add(identity);
      }

      if (entry.active !== speakingNow) {
        entry.active = speakingNow;
        changed = true;
      }
    }

    if (changed) {
      this.localSpeakers.set(speaking);
      this.refreshParticipants();
    }
  }

  private stopAudioLevel(identity: string): void {
    const entry = this.audioAnalysers.get(identity);

    if (!entry) {
      return;
    }

    entry.source.disconnect();
    entry.analyser.disconnect();
    this.audioAnalysers.delete(identity);

    if (entry.active) {
      this.localSpeakers.set(new Set([...this.localSpeakers()].filter((id) => id !== identity)));
    }
  }

  private stopSpeakerPolling(): void {
    if (this.speakerTimer !== null) {
      window.clearInterval(this.speakerTimer);
      this.speakerTimer = null;
    }
  }

  private ensureAudioContext(): AudioContext | null {
    if (this.audioContext) {
      return this.audioContext;
    }

    try {
      this.audioContext = new AudioContext();
      void this.audioContext.resume().catch(() => undefined);

      return this.audioContext;
    } catch {
      return null;
    }
  }

  private describeConnectionError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) {
        return 'No hay conexión con el servidor de radio. Revisa tu red e inténtalo de nuevo.';
      }

      const message = (error.error as { message?: unknown } | null)?.message;

      if (typeof message === 'string' && message.length > 0) {
        return message;
      }
    }

    if (error instanceof Error && error.message.length > 0) {
      return 'No se pudo conectar al servidor de voz. Revisa tu conexión e inténtalo de nuevo.';
    }

    return 'No se pudo conectar al servidor de voz.';
  }

  private describeMicrophoneError(error: unknown): string {
    if (error instanceof DOMException) {
      if (error.name === 'NotAllowedError' || error.name === 'SecurityError') {
        return 'Permiso de micrófono denegado. Actívalo en los ajustes del dispositivo y vuelve a intentarlo.';
      }

      if (error.name === 'NotFoundError') {
        return 'No se encontró un micrófono en este dispositivo.';
      }

      if (error.name === 'NotReadableError') {
        return 'El micrófono está siendo usado por otra aplicación.';
      }
    }

    return 'No se pudo activar el micrófono. Inténtalo de nuevo.';
  }

  private readonly onWindowLeave = (): void => {
    this.stopTransmission();
  };

  private readonly onVisibilityChange = (): void => {
    if (document.visibilityState === 'hidden') {
      this.stopTransmission();
    }
  };

  private teardown(): void {
    this.wantsConnection = false;
    this.clearReconnectTimer();
    window.removeEventListener('blur', this.onWindowLeave);
    window.removeEventListener('pagehide', this.onWindowLeave);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.stopTransmission();
    this.subscriptions.unsubscribe();
    this.clearRemoteAudio();
    void this.livekit.disconnect().catch(() => undefined);
  }

  private async leaveToActivation(): Promise<void> {
    this.wantsConnection = false;
    this.clearReconnectTimer();
    await this.router.navigateByUrl('/activation', { replaceUrl: true });
  }
}
