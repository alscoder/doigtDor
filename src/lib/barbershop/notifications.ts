interface LocalAlertOptions {
  title: string;
  body: string;
  tag?: string;
  tone?: "soft" | "urgent";
}

export async function requestNotificationPermission() {
  if (!("Notification" in window)) return "unsupported";
  if (Notification.permission !== "default") return Notification.permission;
  return Notification.requestPermission();
}

export function triggerLocalAlert({ title, body, tag, tone = "soft" }: LocalAlertOptions) {
  if ("vibrate" in navigator) {
    navigator.vibrate(tone === "urgent" ? [180, 80, 180] : [120]);
  }

  playAlertTone(tone);

  if ("Notification" in window && Notification.permission === "granted") {
    new Notification(title, {
      body,
      tag,
    });
  }
}

export function playAlertTone(tone: "soft" | "urgent" = "soft") {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    const context = new AudioContextClass();
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = "sine";
    oscillator.frequency.value = tone === "urgent" ? 880 : 660;
    gain.gain.value = 0.0001;

    oscillator.connect(gain);
    gain.connect(context.destination);

    const now = context.currentTime;
    gain.gain.exponentialRampToValueAtTime(tone === "urgent" ? 0.08 : 0.045, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
    oscillator.start(now);
    oscillator.stop(now + 0.4);
  } catch {
    // Some mobile browsers block audio until the user interacts with the page.
  }
}

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
}
