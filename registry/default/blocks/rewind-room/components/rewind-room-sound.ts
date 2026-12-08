/**
 * The room's sound, made with the Web Audio API so there are no audio files:
 * a low room tone with mains hum, a click for picking things up, a burst of
 * static between channels, the clunk of a tape, the snap of a lamp switch,
 * paper being unfolded and a pager buzzing.
 * Nothing plays until the visitor turns the sound on.
 */
export function createRoomSound() {
  let ctx: AudioContext | null = null
  let master: GainNode | null = null
  let tone: { stop: () => void } | null = null

  const noiseBuffer = (audio: AudioContext, seconds: number, brown = false) => {
    const buffer = audio.createBuffer(1, Math.floor(audio.sampleRate * seconds), audio.sampleRate)
    const data = buffer.getChannelData(0)
    let last = 0
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1
      if (brown) {
        last = (last + 0.02 * white) / 1.02
        data[i] = last * 3.5
      } else data[i] = white
    }
    return buffer
  }

  const startTone = (audio: AudioContext, out: AudioNode) => {
    const rumble = audio.createBufferSource()
    rumble.buffer = noiseBuffer(audio, 4, true)
    rumble.loop = true
    const low = audio.createBiquadFilter()
    low.type = "lowpass"
    low.frequency.value = 320
    const rumbleGain = audio.createGain()
    rumbleGain.gain.value = 0.22
    rumble.connect(low).connect(rumbleGain).connect(out)
    const hum = audio.createOscillator()
    hum.frequency.value = 50
    const humGain = audio.createGain()
    humGain.gain.value = 0.012
    hum.connect(humGain).connect(out)
    // The CRT's whine, very quiet and high.
    const whine = audio.createOscillator()
    whine.frequency.value = 15625 / 4
    const whineGain = audio.createGain()
    whineGain.gain.value = 0.0016
    whine.connect(whineGain).connect(out)
    rumble.start()
    hum.start()
    whine.start()
    return {
      stop: () => {
        for (const node of [rumble, hum, whine]) node.stop()
      },
    }
  }

  const burst = (seconds: number, frequency: number, q: number, level: number, type: BiquadFilterType = "bandpass") => {
    if (!ctx || !master) return
    const source = ctx.createBufferSource()
    source.buffer = noiseBuffer(ctx, seconds)
    const filter = ctx.createBiquadFilter()
    filter.type = type
    filter.frequency.value = frequency
    filter.Q.value = q
    const gain = ctx.createGain()
    const t = ctx.currentTime
    gain.gain.setValueAtTime(level, t)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds)
    source.connect(filter).connect(gain).connect(master)
    source.start()
  }

  const thump = (frequency: number, seconds: number, level: number) => {
    if (!ctx || !master) return
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    const t = ctx.currentTime
    osc.frequency.setValueAtTime(frequency, t)
    osc.frequency.exponentialRampToValueAtTime(frequency * 0.5, t + seconds)
    gain.gain.setValueAtTime(level, t)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds)
    osc.connect(gain).connect(master)
    osc.start()
    osc.stop(t + seconds)
  }

  return {
    /** Turns sound on or off. Call it from a click so browsers allow audio. */
    setEnabled(on: boolean) {
      if (on) {
        if (!ctx) {
          const Audio = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
          if (!Audio) return
          ctx = new Audio()
          master = ctx.createGain()
          master.gain.value = 0
          master.connect(ctx.destination)
        }
        void ctx.resume()
        if (!tone) tone = startTone(ctx, master!)
        master!.gain.setTargetAtTime(0.9, ctx.currentTime, 0.2)
      } else if (ctx && master) {
        master.gain.setTargetAtTime(0, ctx.currentTime, 0.08)
      }
    },
    click() {
      burst(0.05, 2400, 3, 0.5)
      thump(180, 0.06, 0.25)
    },
    switchLamp() {
      burst(0.03, 3800, 6, 0.7)
      thump(120, 0.05, 0.4)
    },
    static(seconds = 0.35) {
      burst(seconds, 3000, 0.4, 0.22, "highpass")
    },
    tape() {
      thump(90, 0.18, 0.7)
      burst(0.12, 900, 1.5, 0.35)
    },
    /** Crumpled paper opening out: a few dry crackles. */
    paper() {
      if (!ctx) return
      for (let i = 0; i < 5; i++) {
        const at = i * 70 + Math.random() * 40
        window.setTimeout(() => burst(0.06 + Math.random() * 0.06, 2500 + Math.random() * 3000, 1.2, 0.18), at)
      }
    },
    /** The pager going off in your hand. */
    buzz() {
      if (!ctx || !master) return
      const osc = ctx.createOscillator()
      osc.type = "sawtooth"
      osc.frequency.value = 140
      const tremolo = ctx.createOscillator()
      tremolo.frequency.value = 22
      const depth = ctx.createGain()
      depth.gain.value = 0.05
      const gain = ctx.createGain()
      gain.gain.value = 0.05
      tremolo.connect(depth).connect(gain.gain)
      const low = ctx.createBiquadFilter()
      low.type = "lowpass"
      low.frequency.value = 600
      osc.connect(low).connect(gain).connect(master)
      const t = ctx.currentTime
      gain.gain.setValueAtTime(0.05, t)
      gain.gain.setValueAtTime(0, t + 0.7)
      osc.start()
      tremolo.start()
      osc.stop(t + 0.75)
      tremolo.stop(t + 0.75)
    },
    /** A pager key. */
    beep() {
      if (!ctx || !master) return
      const osc = ctx.createOscillator()
      osc.type = "square"
      osc.frequency.value = 2200
      const gain = ctx.createGain()
      const t = ctx.currentTime
      gain.gain.setValueAtTime(0.04, t)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.07)
      osc.connect(gain).connect(master)
      osc.start()
      osc.stop(t + 0.08)
    },
    dispose() {
      tone?.stop()
      tone = null
      void ctx?.close()
      ctx = null
      master = null
    },
  }
}

export type RoomSound = ReturnType<typeof createRoomSound>
