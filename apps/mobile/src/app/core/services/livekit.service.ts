import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import {
  createLocalAudioTrack,
  ExternalE2EEKeyProvider,
  Room,
  RoomEvent,
  Track,
  type LocalAudioTrack,
  type Participant,
  type RemoteAudioTrack,
  type RemoteParticipant,
  type RemoteTrack,
  type RemoteTrackPublication,
} from 'livekit-client';
import type { Observable } from 'rxjs';
import { Subject, firstValueFrom } from 'rxjs';

import { environment } from '../../../environments/environment';
import type { LiveKitTokenResponse } from '../models/device-session.model';

export type LiveKitConnectionState = 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

/**
 * Servicio de LiveKit para PTT (Push-to-Talk).
 *
 * Responsabilidades:
 * - Obtener tokens de acceso desde Laravel (nunca desde el cliente).
 * - Crear y gestionar una Room de LiveKit.
 * - Publicar audio del micrófono local silenciado hasta pulsar PTT.
 * - Suscribirse a pistas de audio remotas.
 * - Manejar desconexión y reconexión.
 *
 * Reglas de seguridad:
 * - Nunca almacena API_SECRET de LiveKit.
 * - Nunca guarda tokens ni claves E2EE en LocalStorage.
 * - Los tokens se obtienen del backend y se mantienen solo en memoria.
 * - La URL de LiveKit se configura desde el entorno o la respuesta del backend.
 */
@Injectable({ providedIn: 'root' })
export class LiveKitService {
  private readonly http = inject(HttpClient);

  private room: Room | null = null;
  private localTrack: LocalAudioTrack | null = null;
  private e2eeWorker: Worker | null = null;
  private channelId: string | null = null;
  private devMode = false;

  private baseUrl = environment.apiBaseUrl;
  private liveKitUrl = environment.liveKitUrl;
  private devKey = '';
  private devE2eeKey: string | null = null;

  readonly connectionState = signal<LiveKitConnectionState>('idle');
  readonly activeSpeakerIdentities = signal<readonly string[]>([]);
  readonly e2eeEnabled = signal(false);

  private readonly trackSubscribed$ = new Subject<{ participant: RemoteParticipant; track: RemoteAudioTrack }>();
  private readonly participantsChanged$ = new Subject<void>();

  get isConnected(): boolean {
    return this.connectionState() === 'connected';
  }

  /**
   * Indica si LiveKit cifró realmente los medios de esta sesión (requiere clave + worker).
   */
  get isE2EEEnabled(): boolean {
    return this.room?.localParticipant.isE2EEEnabled ?? false;
  }

  get participantsChangedObservable(): Observable<void> {
    return this.participantsChanged$.asObservable();
  }

  get participants(): RemoteParticipant[] {
    return this.room ? Array.from(this.room.remoteParticipants.values()) : [];
  }

  get trackSubscribedObservable(): Observable<{ participant: RemoteParticipant; track: RemoteAudioTrack }> {
    return this.trackSubscribed$.asObservable();
  }

  /**
   * Configura el endpoint POC de desarrollo. Solo lo usa `/dev/livekit-poc`;
   * la pantalla real de radio usa `connectToChannel()` con token autenticado.
   */
  configure(baseUrl: string, devKey: string, liveKitUrl?: string): void {
    this.baseUrl = baseUrl;
    this.devKey = devKey;
    this.devMode = devKey !== '';
    if (liveKitUrl) {
      this.liveKitUrl = liveKitUrl;
    }
  }

  /**
   * Establece la clave E2EE para la sesión POC de desarrollo (solo en memoria).
   */
  setE2EEKey(key: string): void {
    this.devE2eeKey = key.trim() === '' ? null : key;
  }

  /**
   * Conecta al canal real obteniendo un token firmado por Laravel.
   */
  async connectToChannel(channelId: string): Promise<void> {
    if (this.devMode) {
      throw new Error('El servicio está configurado en modo desarrollo.');
    }

    this.connectionState.set('connecting');

    try {
      const response = await firstValueFrom(
        this.http.post<LiveKitTokenResponse>(
          `${this.baseUrl}/api/v1/channels/${encodeURIComponent(channelId)}/livekit-token`,
          {},
        ),
      );

      this.channelId = null;
      await this.joinRoom(response.url || this.liveKitUrl, response.token, response.e2ee_key);
      this.channelId = channelId;
    } catch (error) {
      if (this.connectionState() !== 'disconnected') {
        this.connectionState.set('disconnected');
      }

      throw error;
    }
  }

  /**
   * Conecta a una sala usando el endpoint POC (solo desarrollo).
   */
  async connect(identity: string, roomName: string): Promise<void> {
    if (!this.devMode) {
      throw new Error('El servicio no está configurado en modo desarrollo.');
    }

    this.connectionState.set('connecting');

    const response = await firstValueFrom(
      this.http.post<{ token: string }>(
        `${this.baseUrl}/api/dev/livekit/token`,
        {
          identity,
          room: roomName,
          ttl: 600,
        },
        { headers: { 'X-Dev-Key': this.devKey } },
      ),
    );

    await this.joinRoom(this.liveKitUrl, response.token, this.devE2eeKey);
  }

  /**
   * Reconecta al canal actual con un token nuevo.
   */
  async reconnect(): Promise<void> {
    const channelId = this.channelId;

    if (channelId === null) {
      throw new Error('No hay un canal activo para reconectar.');
    }

    await this.disconnect();
    await this.connectToChannel(channelId);
  }

  /**
   * Publica el micrófono local en la sala.
   */
  async publishMicrophone(): Promise<void> {
    if (!this.isConnected || !this.room) {
      throw new Error('No hay conexión activa a la sala.');
    }

    if (this.localTrack) {
      return;
    }

    // createLocalAudioTrack marca la fuente como micrófono; sin ello LiveKit la
    // considera "unknown" y rechaza la publicación (el token sólo autoriza microphone).
    const track = await createLocalAudioTrack({
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    });

    // PTT: la pista se publica silenciada; sólo se activa mientras se mantiene pulsado.
    await track.mute();
    await this.room.localParticipant.publishTrack(track, { source: Track.Source.Microphone });

    this.localTrack = track;
  }

  /**
   * Despublica el micrófono local. No depende del estado de conexión: si la
   * sala se perdió, la pista debe detenerse igualmente para no dejar el
   * micrófono capturando audio en segundo plano.
   */
  async unpublishMicrophone(): Promise<void> {
    if (!this.localTrack) {
      return;
    }

    const track = this.localTrack;
    this.localTrack = null;

    if (this.room) {
      try {
        await this.room.localParticipant.unpublishTrack(track);
      } catch {
        // La sala ya puede estar cerrada; la pista se detiene igualmente.
      }
    }

    track.stop();
  }

  /**
   * Activa o desactiva el micrófono local.
   */
  async setMicrophoneEnabled(enabled: boolean): Promise<void> {
    if (!this.localTrack) {
      throw new Error('El micrófono no está preparado.');
    }

    if (enabled) {
      await this.localTrack.unmute();
    } else {
      await this.localTrack.mute();
    }
  }

  get isMicrophoneEnabled(): boolean {
    return this.localTrack !== null && !this.localTrack.isMuted;
  }

  get hasMicrophone(): boolean {
    return this.localTrack !== null;
  }

  /**
   * Desconecta de la sala y limpia recursos.
   */
  async disconnect(): Promise<void> {
    await this.unpublishMicrophone();

    if (this.room) {
      await this.room.disconnect();
      this.room = null;
    }

    if (this.e2eeWorker) {
      this.e2eeWorker.terminate();
      this.e2eeWorker = null;
    }

    this.channelId = null;
    this.devE2eeKey = null;
    this.connectionState.set('disconnected');
    this.activeSpeakerIdentities.set([]);
    this.e2eeEnabled.set(false);
  }

  /**
   * Reproduce una pista de audio remota en un elemento HTMLAudioElement.
   */
  attachAudioToElement(track: RemoteAudioTrack, element: HTMLAudioElement): void {
    track.attach(element);
  }

  /**
   * Desvincula una pista de un elemento.
   */
  detachAudioFromElement(track: RemoteAudioTrack, element: HTMLAudioElement): void {
    track.detach(element);
  }

  private async joinRoom(url: string, token: string, e2eeKey: string | null): Promise<void> {
    if (this.room) {
      await this.disconnect();
      this.connectionState.set('connecting');
    }

    const roomOptions: ConstructorParameters<typeof Room>[0] = {
      adaptiveStream: true,
      dynacast: true,
    };

    if (e2eeKey) {
      const keyProvider = new ExternalE2EEKeyProvider();
      await keyProvider.setKey(e2eeKey);
      this.e2eeWorker = new Worker(new URL('assets/livekit/livekit-client.e2ee.worker.mjs', document.baseURI), {
        type: 'module',
      });
      roomOptions.e2ee = { keyProvider, worker: this.e2eeWorker };
    }

    const room = new Room(roomOptions);
    this.registerRoomEvents(room);

    try {
      await room.connect(url, token);
    } catch (error) {
      this.room = null;
      this.connectionState.set('disconnected');
      room.removeAllListeners();

      throw error;
    }

    if (e2eeKey) {
      // Con las opciones e2ee el manager se inicializa, pero el cifrado de medios
      // sólo se activa explícitamente después de conectar.
      await room.setE2EEEnabled(true);
    }

    this.room = room;
    this.e2eeEnabled.set(this.isE2EEEnabled);
    this.connectionState.set('connected');
    this.participantsChanged$.next();
  }

  private registerRoomEvents(room: Room): void {
    room.on(RoomEvent.ConnectionStateChanged, (state) => {
      if (state === 'connected') {
        this.connectionState.set('connected');
      } else if (state === 'reconnecting' || state === 'signalReconnecting') {
        this.connectionState.set('reconnecting');
      } else if (state === 'connecting') {
        this.connectionState.set('connecting');
      } else {
        this.connectionState.set('disconnected');
      }
    });

    room.on(RoomEvent.Disconnected, () => {
      this.connectionState.set('disconnected');
      this.activeSpeakerIdentities.set([]);
      this.participantsChanged$.next();
    });

    room.on(RoomEvent.ActiveSpeakersChanged, (speakers: Participant[]) => {
      this.activeSpeakerIdentities.set(speakers.map((speaker) => speaker.identity));
      this.participantsChanged$.next();
    });

    room.on(RoomEvent.ParticipantConnected, () => this.participantsChanged$.next());
    room.on(RoomEvent.ParticipantDisconnected, () => this.participantsChanged$.next());
    room.on(RoomEvent.TrackPublished, () => this.participantsChanged$.next());
    room.on(RoomEvent.TrackUnpublished, () => this.participantsChanged$.next());
    room.on(RoomEvent.TrackMuted, () => this.participantsChanged$.next());
    room.on(RoomEvent.TrackUnmuted, () => this.participantsChanged$.next());

    room.on(RoomEvent.EncryptionError, (error: Error, participant?: Participant) => {
      console.error(`LiveKit: error de cifrado (${participant?.identity ?? 'local'}):`, error);
    });

    room.on(
      RoomEvent.TrackSubscribed,
      (track: RemoteTrack, publication: RemoteTrackPublication, participant: RemoteParticipant) => {
        if (track.kind === 'audio') {
          this.trackSubscribed$.next({ participant, track: track as RemoteAudioTrack });
        }
      },
    );
  }
}
