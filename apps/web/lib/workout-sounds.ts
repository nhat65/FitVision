"use client";

/**
 * Âm thanh phản hồi khi tập bằng AI (Web Audio API, không cần file ngoài).
 *
 * Mỗi sự kiện có một "câu" riêng để người tập nghe là biết chuyện gì:
 * - rep thường: 1 tiếng ngắn, cao.
 * - rep cuối của set (còn set sau): 2 nốt đi lên.
 * - rep cuối của set cuối: 3 nốt fanfare ngắn.
 * - hết giờ nghỉ: 2 tiếng đều + 1 tiếng cao hơn.
 *
 * Dùng chung một AudioContext để tránh tạo mới mỗi rep (gây trễ và hao tài
 * nguyên); unlock một lần trong cú click bắt đầu tập để vượt autoplay policy.
 */

type Note = {
  freq: number;
  /** Thời điểm bắt đầu, tính bằng giây kể từ lúc phát. */
  at: number;
  /** Độ dài nốt, giây. */
  duration: number;
  gain?: number;
  type?: OscillatorType;
};

let audioContext: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ??
    (window as typeof window & { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;

  if (!audioContext) audioContext = new Ctor();
  if (audioContext.state === "suspended") {
    void audioContext.resume();
  }
  return audioContext;
}

function playNotes(notes: Note[]) {
  const ctx = getContext();
  if (!ctx) return;

  const startAt = ctx.currentTime;
  for (const note of notes) {
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    const noteStart = startAt + note.at;
    const peak = note.gain ?? 0.2;

    oscillator.type = note.type ?? "sine";
    oscillator.frequency.setValueAtTime(note.freq, noteStart);

    // Envelope ngắn để không bị "pop" ở đầu/cuối nốt.
    gainNode.gain.setValueAtTime(0.0001, noteStart);
    gainNode.gain.exponentialRampToValueAtTime(peak, noteStart + 0.012);
    gainNode.gain.exponentialRampToValueAtTime(
      0.0001,
      noteStart + note.duration,
    );

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    oscillator.start(noteStart);
    oscillator.stop(noteStart + note.duration + 0.02);
  }
}

/**
 * Gọi trong một user gesture (click Bắt đầu) để mở khoá audio trên Safari/iOS.
 * Phát một mẫu gần như im lặng.
 */
export function unlockWorkoutAudio() {
  const ctx = getContext();
  if (!ctx) return;
  try {
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(0.0001, ctx.currentTime);
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + 0.01);
  } catch {
    /* ignore */
  }
}

/** Một rep bình thường. */
export function playRepTick() {
  playNotes([{ freq: 880, at: 0, duration: 0.09, gain: 0.2 }]);
}

/** Rep cuối của set, vẫn còn set tiếp theo (bắt đầu nghỉ). */
export function playSetComplete() {
  playNotes([
    { freq: 987.77, at: 0, duration: 0.11, gain: 0.22 },
    { freq: 1318.51, at: 0.12, duration: 0.16, gain: 0.24 },
  ]);
}

/** Rep cuối của set cuối — hoàn thành bài tập. */
export function playExerciseComplete() {
  playNotes([
    { freq: 659.25, at: 0, duration: 0.12, gain: 0.2 },
    { freq: 880, at: 0.13, duration: 0.12, gain: 0.22 },
    { freq: 1318.51, at: 0.26, duration: 0.22, gain: 0.24 },
  ]);
}

/** Hết giờ nghỉ giữa các set. */
export function playRestEnd() {
  playNotes([
    { freq: 660, at: 0, duration: 0.12, gain: 0.18, type: "triangle" },
    { freq: 660, at: 0.18, duration: 0.12, gain: 0.18, type: "triangle" },
    { freq: 990, at: 0.36, duration: 0.18, gain: 0.2, type: "triangle" },
  ]);
}
