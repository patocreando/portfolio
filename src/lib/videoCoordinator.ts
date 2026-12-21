/**
 * Global video decoder & audio coordinator for mobile/desktop stability.
 * Guarantees strictly 1 active video decoder across the entire portfolio
 * and notifies HeroScene whenever any video is playing with sound.
 */

type PlayClaimListener = (activeId: string | null) => void;
type AudioStateListener = (hasAudio: boolean) => void;

const playClaimListeners = new Set<PlayClaimListener>();
const audioStateListeners = new Set<AudioStateListener>();

let activeVideoId: string | null = null;
const audibleIds = new Set<string>();

function emitPlayClaim(): void {
  playClaimListeners.forEach((listener) => listener(activeVideoId));
}

function emitAudioState(): void {
  const hasAudio = audibleIds.size > 0;
  audioStateListeners.forEach((listener) => listener(hasAudio));
}

export function claimVideoPlayback(id: string, withAudio: boolean): void {
  activeVideoId = id;
  if (withAudio) {
    audibleIds.clear();
    audibleIds.add(id);
  } else {
    audibleIds.delete(id);
  }
  emitPlayClaim();
  emitAudioState();
}

export function releaseVideoPlayback(id: string): void {
  if (activeVideoId === id) {
    activeVideoId = null;
  }
  if (audibleIds.delete(id)) {
    emitAudioState();
  }
}

export function updateVideoAudio(id: string, audioActive: boolean): void {
  const prevSize = audibleIds.size;
  if (audioActive) {
    activeVideoId = id;
    audibleIds.clear();
    audibleIds.add(id);
    emitPlayClaim();
    emitAudioState();
    return;
  }
  audibleIds.delete(id);
  if (prevSize !== audibleIds.size) {
    emitAudioState();
  }
}

export function stopAllVideos(): void {
  const hadActive = activeVideoId !== null;
  const hadAudio = audibleIds.size > 0;
  activeVideoId = null;
  audibleIds.clear();
  if (hadActive) emitPlayClaim();
  if (hadAudio) emitAudioState();
}

export function getActiveVideoId(): string | null {
  return activeVideoId;
}

export function hasActiveAudio(): boolean {
  return audibleIds.size > 0;
}

export function subscribePlayClaim(listener: PlayClaimListener): () => void {
  playClaimListeners.add(listener);
  return () => {
    playClaimListeners.delete(listener);
  };
}

export function subscribeAudioState(listener: AudioStateListener): () => void {
  audioStateListeners.add(listener);
  return () => {
    audioStateListeners.delete(listener);
  };
}
