/** Reads a message aloud, replacing anything still being read. Browsers only allow it after the user has tapped something on the page. */
export function speak(text: string): void {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
  }
}

/** Stops reading at once. */
export function stopSpeaking(): void {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}