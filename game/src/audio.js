let context;
export function blip(kind = 'card') {
  try {
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Audio) return;
    context ||= new Audio();
    if (context.state === 'suspended') context.resume().catch(() => {});
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(kind === 'hit' ? 135 : kind === 'win' ? 660 : 340, context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(kind === 'hit' ? 65 : 220, context.currentTime + 0.1);
    gain.gain.setValueAtTime(0.035, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.12);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.13);
  } catch { /* Audio is optional; blocked audio never interrupts play. */ }
}
