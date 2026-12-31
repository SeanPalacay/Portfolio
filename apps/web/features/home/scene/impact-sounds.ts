const SILENCE = 0.16
const RING_FOR = 8

function noise(ac: BaseAudioContext, seconds: number, shape: (share: number) => number) {
	const buffer = ac.createBuffer(2, Math.ceil(ac.sampleRate * seconds), ac.sampleRate)
	for (const channel of [0, 1]) {
		const data = buffer.getChannelData(channel)
		for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * shape(i / data.length)
	}
	return buffer
}

/** The collision in sound: a rise with a heartbeat, a breath of silence, the blast, then ringing ears. */
export function scoreImpact(ac: BaseAudioContext, lead: number) {
	const now = ac.currentTime + 0.02
	const hit = now + Math.max(0.05, lead)
	const hush = Math.max(now + 0.01, hit - SILENCE)

	const limiter = ac.createDynamicsCompressor()
	limiter.threshold.value = -8
	limiter.ratio.value = 14
	limiter.attack.value = 0.002
	limiter.release.value = 0.22
	const master = ac.createGain()
	master.gain.value = 0.6
	limiter.connect(master).connect(ac.destination)

	const hall = ac.createConvolver()
	hall.buffer = noise(ac, 5, share => (1 - share) ** 3.2)
	const hallLevel = ac.createGain()
	hallLevel.gain.value = 0.5
	hall.connect(hallLevel).connect(limiter)

	const level = (value: number, ...to: AudioNode[]) => {
		const node = ac.createGain()
		node.gain.value = value
		for (const target of to) node.connect(target)
		return node
	}
	const filter = (type: BiquadFilterType, frequency: number, q: number, to: AudioNode) => {
		const node = ac.createBiquadFilter()
		node.type = type
		node.frequency.value = frequency
		node.Q.value = q
		node.connect(to)
		return node
	}
	const tone = (
		type: OscillatorType,
		frequency: number,
		from: number,
		until: number,
		to: AudioNode
	) => {
		const node = ac.createOscillator()
		node.type = type
		node.frequency.setValueAtTime(frequency, from)
		node.connect(to)
		node.start(from)
		node.stop(until)
		return node
	}
	const hiss = (buffer: AudioBuffer, from: number, until: number, to: AudioNode, loop = false) => {
		const node = ac.createBufferSource()
		node.buffer = buffer
		node.loop = loop
		node.connect(to)
		node.start(from)
		node.stop(until)
	}

	const boom = (at: number, volume: number) => {
		const body = level(0, limiter)
		body.gain.setValueAtTime(0.0001, at)
		body.gain.exponentialRampToValueAtTime(volume, at + 0.012)
		body.gain.exponentialRampToValueAtTime(0.001, at + 0.5)
		tone("sine", 118, at, at + 0.55, body).frequency.exponentialRampToValueAtTime(41, at + 0.16)
	}

	if (lead > 0.6) {
		const rise = level(0, limiter, level(0.35, hall))
		rise.gain.setValueAtTime(0.015, now)
		rise.gain.exponentialRampToValueAtTime(0.62, hush)
		rise.gain.setTargetAtTime(0, hush, 0.012)

		const wind = filter("bandpass", 240, 1.1, level(1.1, rise))
		wind.frequency.setValueAtTime(240, now)
		wind.frequency.exponentialRampToValueAtTime(5200, hush)
		hiss(
			noise(ac, 3, () => 1),
			now,
			hit,
			wind,
			true
		)

		const choir = filter("lowpass", 260, 3, level(0.2, rise))
		choir.frequency.setValueAtTime(260, now)
		choir.frequency.exponentialRampToValueAtTime(5200, hush)
		for (const [i, pitch] of [55, 55.6, 82.4, 110.7, 164.1].entries()) {
			const voice = tone("sawtooth", pitch, now, hit, choir)
			voice.detune.value = (i - 2) * 6
			voice.frequency.exponentialRampToValueAtTime(pitch * 3.2, hush)
		}
		for (let before = Math.floor(lead); before >= 1; before--) {
			const force = 0.35 + 0.55 * (1 - before / 10)
			boom(hit - before, force)
			boom(hit - before + 0.24, force * 0.6)
			if (before <= 3) boom(hit - before + 0.5, force * 0.9)
		}
	}

	const blast = level(1, limiter, level(0.8, hall))
	const sub = level(0, blast)
	sub.gain.setValueAtTime(0.0001, hit)
	sub.gain.exponentialRampToValueAtTime(1.25, hit + 0.015)
	sub.gain.exponentialRampToValueAtTime(0.001, hit + 4.2)
	tone("sine", 128, hit, hit + 4.3, sub).frequency.exponentialRampToValueAtTime(25, hit + 1.6)
	const growl = level(0, filter("lowpass", 420, 0.7, blast))
	growl.gain.setValueAtTime(0.5, hit)
	growl.gain.exponentialRampToValueAtTime(0.001, hit + 2.4)
	tone("sawtooth", 74, hit, hit + 2.5, growl).frequency.exponentialRampToValueAtTime(29, hit + 1.4)

	const debris = filter("lowpass", 9000, 0.5, level(1.05, blast))
	debris.frequency.setValueAtTime(9000, hit)
	debris.frequency.exponentialRampToValueAtTime(90, hit + 2.8)
	hiss(
		noise(ac, 3.4, share => (1 - share) ** 2.4),
		hit,
		hit + 3.4,
		debris
	)
	hiss(
		noise(ac, 0.09, share => (1 - share) ** 2),
		hit,
		hit + 0.1,
		filter("highpass", 2400, 0.7, blast)
	)
	for (const [i, pitch] of [211, 347, 529, 811, 1327].entries()) {
		const metal = level(0, blast)
		metal.gain.setValueAtTime(0.11 / (1 + i * 0.4), hit)
		metal.gain.exponentialRampToValueAtTime(0.0001, hit + 2.6 - i * 0.35)
		tone("sine", pitch, hit, hit + 2.7, metal)
	}

	for (const [pitch, volume] of [
		[3640, 0.085],
		[3652, 0.06],
		[6120, 0.022],
	] as const) {
		const ears = level(0, limiter)
		ears.gain.setValueAtTime(0, hit + 0.12)
		ears.gain.linearRampToValueAtTime(volume, hit + 0.7)
		ears.gain.setValueAtTime(volume, hit + 3)
		ears.gain.exponentialRampToValueAtTime(0.0001, hit + RING_FOR)
		tone("sine", pitch, hit + 0.1, hit + RING_FOR, ears)
	}
	return RING_FOR + lead
}
