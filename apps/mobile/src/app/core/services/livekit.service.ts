import { Injectable } from '@angular/core';
import { createLocalAudioTrack, ExternalE2EEKeyProvider, Room, RoomEvent, Track } from 'livekit-client';
import type {
  LocalAudioTrack,
  Participant,
  RemoteAudioTrack,
  RemoteParticipant,
  RemoteTrack,
  RemoteTrackPublication,
} from 'livekit-client';
import type { Observable } from 'rxjs';
import { Subject } from 'rxjs';

import { environment } from '../../../environments/environment';

/**
 * Servicio de LiveKit para PTT (Push-to-Talk).
 *
 * Responsabilidades:
 * - Conectar al endpoint de Laravel para obtener tokens de acceso.
 * - Crear y gestionar una Room de LiveKit.
 * - Publicar audio del micrófono local.
 * - Suscribirse a pistas de audio remotas.
 * - Manejar desconexión y reconexión.
 *
 * Reglas de seguridad:
 * - Nunca almacena API_SECRET de LiveKit.
 * - Nunca guarda tokens en LocalStorage.
 * - Los tokens se obtienen del backend y se mantienen solo en memoria.
 * - La URL de LiveKit se configura desde el entorno, nunca hardcodeada.
 */
@Injectable({ providedIn: 'root' })
export class LiveKitService {
  private room: Room | null = null;
  private localTrack: LocalAudioTrack | null = null;
  private e2eeKey: string | null = null;
  private e2eeWorker: Worker | null = null;
  private _isConnected = false;

  private baseUrl = environment.apiBaseUrl;
  private liveKitUrl = environment.liveKitUrl;
  private devKey = '';

  private readonly trackSubscribed$ = new Subject<{ participant: RemoteParticipant; track: RemoteAudioTrack }>();
  private readonly participantsChanged$ = new Subject<void>();

  get isConnected(): boolean {
    return this._isConnected;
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
   * Configura la URL base del backend, la URL de LiveKit y la clave de desarrollo.
   */
  configure(baseUrl: string, devKey: string, liveKitUrl?: string): void {
    this.baseUrl = baseUrl;
    this.devKey = devKey;
    if (liveKitUrl) {
      this.liveKitUrl = liveKitUrl;
    }
  }

  /**
   * Establece la clave E2EE para la sesión actual (solo en memoria).
   */
  setE2EEKey(key: string): void {
    this.e2eeKey = key;
  }

  /**
   * Obtiene un token de LiveKit desde el endpoint POC de Laravel.
   */
  private async fetchToken(identity: string, room: string): Promise<string> {
    const response = await fetch(`${this.baseUrl}/api/dev/livekit/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Dev-Key': this.devKey,
      },
      body: JSON.stringify({ identity, room, ttl: 600 }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Error obteniendo token: ${response.status} ${errorText}`);
    }

    const data = await response.json();
    return data.token;
  }

  /**
   * Conecta a una sala de LiveKit.
   */
  async connect(identity: string, roomName: string): Promise<void> {
    if (this._isConnected) {
      throw new Error('Ya hay una conexión activa.');
    }

    const token = await this.fetchToken(identity, roomName);

    const roomOptions: any = {
      adaptiveStream: true,
      dynacast: true,
    };

    if (this.e2eeKey) {
      const keyProvider = new ExternalE2EEKeyProvider();
      await keyProvider.setKey(this.e2eeKey);
      this.e2eeWorker = new Worker(new URL('assets/livekit/livekit-client.e2ee.worker.mjs', document.baseURI), {
        type: 'module',
      });
      roomOptions.e2ee = { keyProvider, worker: this.e2eeWorker };
    }

    const room = new Room(roomOptions);

    room.on(RoomEvent.Connected, () => {
      this._isConnected = true;
      console.log('LiveKit: conectado a la sala');
    });

    room.on(RoomEvent.Disconnected, () => {
      this._isConnected = false;
      console.warn('LiveKit: desconectado de la sala');
    });

    room.on(RoomEvent.Reconnected, () => {
      this._isConnected = true;
      console.log('LiveKit: reconectado a la sala');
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

    await room.connect(this.liveKitUrl, token);

    if (this.e2eeKey) {
      // Con las opciones e2ee el manager se inicializa, pero el cifrado de medios
      // sólo se activa explícitamente después de conectar.
      await room.setE2EEEnabled(true);
    }

    this.room = room;
  }

  /**
   * Publica el micrófono local en la sala.
   */
  async publishMicrophone(): Promise<void> {
    if (!this._isConnected) {
      throw new Error('No hay conexión activa a la sala.');
    }

    if (this.localTrack) {
      return; // Ya hay una pista local publicada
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
    await this.room!.localParticipant.publishTrack(track, { source: Track.Source.Microphone });

    this.localTrack = track;
  }

  /**
   * Despublica el micrófono local.
   */
  async unpublishMicrophone(): Promise<void> {
    if (!this._isConnected || !this.localTrack) {
      return;
    }

    await this.room!.localParticipant.unpublishTrack(this.localTrack);
    this.localTrack.stop();
    this.localTrack = null;
  }

  /**
   * Activa o desactiva el micrófono local.
   */
  setMicrophoneEnabled(enabled: boolean): void {
    if (this.localTrack) {
      if (enabled) {
        this.localTrack.unmute();
      } else {
        this.localTrack.mute();
      }
    }
  }

  /**
   * Desconecta de la sala y limpia recursos.
   */
  async disconnect(): Promise<void> {
    await this.unpublishMicrophone();

    if (this.room) {
      await this.room.disconnect();
      this.room = null;
      this._isConnected = false;
    }

    if (this.e2eeWorker) {
      this.e2eeWorker.terminate();
      this.e2eeWorker = null;
    }

    this.e2eeKey = null;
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
}
