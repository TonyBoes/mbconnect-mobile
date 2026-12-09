import { AppState } from 'react-native';

/** Live listeners close while the app is not in the foreground and reopen when it returns. Call the result to let go. */
export function bindToAppState(listener: { pause(): void; resume(): void }): () => void {
  const sub = AppState.addEventListener('change', (s) => (s === 'active' ? listener.resume() : listener.pause()));
  return () => {
    sub.remove();
    listener.pause();
  };
}
