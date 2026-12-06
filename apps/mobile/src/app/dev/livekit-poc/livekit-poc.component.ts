import { CommonModule } from '@angular/common';
import type { ElementRef, AfterViewInit, OnDestroy } from '@angular/core';
import { signal, inject, Component, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';
import type { RemoteParticipant } from 'livekit-client';
import type { Subscription } from 'rxjs';

import { LiveKitService } from '../../core/services/livekit.service';

type PocDevice = 'test-device-a' | 'test-device-b';

@Component({
  selector: 'app-livekit-poc',
  templateUrl: 'livekit-poc.component.html',
  styleUrls: ['livekit-poc.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent, IonHeader, IonTitle, IonToolbar],
})
export class LiveKitPocComponent implements AfterViewInit, OnDestroy {
  readonly audioElement = viewChild<ElementRef<HTMLAudioElement>>('remoteAudio');

  readonly connected = signal(false);
  readonly connecting = signal(false);
  readonly microphoneEnabled = signal(false);
  readonly publishing = signal(false);
  readonly e2eeEnabled = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly participants = signal<RemoteParticipant[]>([]);

  readonly identity = signal<PocDevice>('test-device-a');
  readonly roomName = signal('sala-prueba');
  readonly e2eeKey = signal('');

  private audioElements = new Map<string, HTMLAudioElement>();
  private trackSubscribedSubscription: Subscription | null = null;
  private participantsSubscription: Subscription | null = null;

  private readonly livekit = inject(LiveKitService);

  constructor() {}

  async ngAfterViewInit(): Promise<void> {
    this.livekit.configure('http://127.0.0.1:8000', 'dev-key-1234567890-abcdef-ghij');

    this.trackSubscribedSubscription = this.livekit.trackSubscribedObservable.subscribe(({ participant, track }) => {
      this.onTrackSubscribed(participant, track);
    });

    this.participantsSubscription = this.livekit.participantsChangedObservable.subscribe(() => {
      this.participants.set([...this.livekit.participants]);
    });
  }

  async connect(): Promise<void> {
    this.errorMessage.set(null);
    this.connecting.set(true);

    try {
      if (this.e2eeKey()) {
        this.livekit.setE2EEKey(this.e2eeKey());
      }

      await this.livekit.connect(this.identity(), this.roomName());
      this.connected.set(true);
      this.participants.set([...this.livekit.participants]);
      this.e2eeEnabled.set(this.livekit.isE2EEEnabled);
    } catch (err) {
      this.errorMessage.set(err instanceof Error ? err.message : 'Error conectando');
      console.error('LiveKit PoC connection error:', err);
    } finally {
      this.connecting.set(false);
    }
  }

  async disconnect(): Promise<void> {
    this.publishing.set(false);
    this.microphoneEnabled.set(false);
    this.participants.set([]);

    try {
      await this.livekit.disconnect();
      this.connected.set(false);
      this.e2eeEnabled.set(false);
      this.audioElements.clear();
      const el = this.audioElement()?.nativeElement;
      if (el) {
        el.srcObject = null;
      }
    } catch (err) {
      this.errorMessage.set(err instanceof Error ? err.message : 'Error desconectando');
      console.error('LiveKit PoC disconnect error:', err);
    }
  }

  async unpublishMicrophone(): Promise<void> {
    await this.livekit.unpublishMicrophone();
    this.publishing.set(false);
    this.microphoneEnabled.set(false);
  }

  /**
   * PTT: al mantener pulsado se publica (una vez) y se activa el micrófono.
   */
  async onPointerDown(event: PointerEvent): Promise<void> {
    if (!this.connected() || this.connecting()) {
      return;
    }

    const target = event.currentTarget as HTMLElement | null;
    // Captura el puntero para recibir pointerup aunque el dedo salga del botón.
    target?.setPointerCapture?.(event.pointerId);

    this.errorMessage.set(null);

    try {
      if (!this.publishing()) {
        await this.livekit.publishMicrophone();
        this.publishing.set(true);
      }

      this.livekit.setMicrophoneEnabled(true);
      this.microphoneEnabled.set(true);
    } catch (err) {
      this.errorMessage.set(err instanceof Error ? err.message : 'Error activando el micrófono');
      console.error('LiveKit PoC publish error:', err);
    }
  }

  /**
   * PTT: soltar, cancelar el gesto o perder la captura corta la transmisión.
   */
  onPointerUp(): void {
    this.stopTalking();
  }

  onPointerCancel(): void {
    this.stopTalking();
  }

  onLostPointerCapture(): void {
    this.stopTalking();
  }

  private stopTalking(): void {
    if (!this.microphoneEnabled()) {
      return;
    }

    this.livekit.setMicrophoneEnabled(false);
    this.microphoneEnabled.set(false);
  }

  onTrackSubscribed(participant: RemoteParticipant, track: any): void {
    const participantId = participant.identity;
    const el = document.createElement('audio');
    el.autoplay = true;
    el.muted = false;
    el.setAttribute('playsinline', 'true');
    document.body.appendChild(el);
    this.audioElements.set(participantId, el);
    track.attach(el);
  }

  ngOnDestroy(): void {
    this.trackSubscribedSubscription?.unsubscribe();
    this.participantsSubscription?.unsubscribe();
    this.audioElements.forEach((el) => {
      el.remove();
    });
    this.audioElements.clear();
    this.disconnect();
  }
}
