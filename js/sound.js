const POP_HZ = { big: 300, normal: 400, small: 520, mini: 680, micro: 900 };
const VOLUME = 0.25;
const SILENT = 0.001; // 指数カーブは0にできない

/** 音が使えない環境でもゲームを止めないよう、失敗はすべて無視する */
export function createSound(
  AudioContextClass = globalThis.AudioContext ?? globalThis.webkitAudioContext,
) {
  let ctx = null;

  function play({ type, from, to, duration, lowpass }) {
    // 停止中に予約した音は復帰時に重なって鳴るので、鳴らせるときだけ予約する
    if (!sound.enabled || ctx?.state !== 'running') return;
    try {
      const now = ctx.currentTime;
      const end = now + duration;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, now);
      osc.frequency.exponentialRampToValueAtTime(to, end);
      gain.gain.setValueAtTime(VOLUME, now);
      gain.gain.exponentialRampToValueAtTime(SILENT, end);
      let output = osc;
      if (lowpass) {
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(lowpass, now);
        output.connect(filter);
        output = filter;
      }
      output.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(end);
    } catch {
      // 鳴らせなければ無音で続ける
    }
  }

  const sound = {
    enabled: true,
    /** スマホでは操作の中で呼ばないと音が出ない。停止していれば復帰させる */
    unlock() {
      try {
        ctx ??= new AudioContextClass();
        if (ctx.state !== 'running') ctx.resume()?.catch(() => {});
      } catch {
        // 音なしで続ける
      }
    },
    pop(sizeId) {
      const from = POP_HZ[sizeId];
      play({ type: 'sine', from, to: from * 2, duration: 0.12 });
    },
    miss() {
      play({ type: 'sawtooth', from: 160, to: 70, duration: 0.3, lowpass: 500 });
    },
  };
  return sound;
}
