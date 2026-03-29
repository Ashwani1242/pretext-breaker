
import { prepareWithSegments, layoutWithLines } from '@chenglou/pretext'

const canvas = document.getElementById('canvas') as HTMLCanvasElement
const ctx = canvas.getContext('2d')!

const FF     = '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif'
const MONO   = '"SF Mono", ui-monospace, Menlo, "Courier New", monospace'
const BODY   = `15px ${FF}`
const HUD    = `bold 11px ${MONO}`
const LH     = 30
const PAD_X  = 72
const TOP    = 72
const BALL_R = 7
const PADDLE_H = 10

const SOURCES = [
  'The quick brown fox jumps over the lazy dog. ' +
  'Text layout is the invisible craft that makes reading feel effortless. ' +
  'Every line break every word space every soft hyphen is a decision made by the engine. ' +
  'Pretext measures each segment once and lays the rest out in pure arithmetic. ' +
  'No reflow. No DOM reads. Just numbers flowing from left to right and back again. ' +
  'Languages shape the rules. Arabic bends them rightward. Thai skips the spaces entirely. ' +
  'CJK breaks anywhere it pleases. Emoji clusters stretch wider than their codepoints suggest. ' +
  'Punctuation clings to its preceding word like a barnacle to a hull. ' +
  'Soft hyphens hide until the moment they are needed then reveal themselves at the line edge. ' +
  'Non-breaking spaces hold words together through the roughest of wrapping storms. ' +
  'A layout engine that knows these facts deserves to be played with seriously. ' +
  'Canvas measureText is the ground truth. The DOM is just a consumer of its output. ' +
  'Segment widths cached once reused forever across every resize and reflow call. ' +
  'The hot path is arithmetic. The cold path is measurement. Know which you are in.',

  'The universe is under no obligation to make sense to you. ' +
  'We are a way for the cosmos to know itself through carbon and curiosity. ' +
  'Somewhere something incredible is waiting to be known and named and measured. ' +
  'The surface of the Earth is the shore of the cosmic ocean and we have just begun to wet our feet. ' +
  'Two possibilities exist either we are alone in the universe or we are not. Both are equally terrifying. ' +
  'Exploration is not a choice really it is an imperative woven into the double helix of our nature. ' +
  'Mars is there waiting to be reached. The question is only whether we have the will to go. ' +
  'In the beginning the universe was created. This made a lot of people very angry and is widely regarded as a bad move. ' +
  'Space is big really big you just will not believe how vastly hugely mind-bogglingly big it is. ' +
  'To confine our attention to terrestrial matters would be to limit the human spirit unnecessarily. ' +
  'We choose to go to the Moon not because it is easy but because it is hard and worth doing well. ' +
  'The sky is not the limit. The sky is just where the atmosphere ends and everything else begins. ' +
  'Every star you see in the night sky is bigger and brighter than our own sun viewed from a different distance. ' +
  'Black holes are not vacuum cleaners they are extremely dense objects that curve spacetime dramatically.',

  'Consciousness is the last great mystery and the one closest to home. ' +
  'What is it like to be a bat flying through a sonar painted darkness that humans cannot imagine. ' +
  'The hard problem of consciousness is explaining why physical processes give rise to subjective experience at all. ' +
  'We are not our neurons but we could not exist without them firing in their strange orchestrated patterns. ' +
  'Free will may be an illusion but it is an illusion we cannot live without comfortably or practically. ' +
  'Language is not just a tool for communication it is the architecture of thought itself. ' +
  'The map is not the territory and the word is not the thing but we confuse them constantly. ' +
  'Every perception is a hallucination that happens to be corroborated by sensory evidence in the moment. ' +
  'Memory is reconstruction not playback and every act of remembering changes what is remembered slightly. ' +
  'Intelligence is whatever machines have not done yet according to the most cynical definition available. ' +
  'To think is to forget differences to generalize to abstract and that forgetting is called knowledge. ' +
  'The unexamined life is not worth living but the over-examined life can become its own kind of paralysis. ' +
  'Minds are what brains do in the same way that flight is what certain arrangements of feathers and bones do.',

  'Move fast and break things was a philosophy that eventually broke the people who followed it. ' +
  'The internet is the largest experiment in anarchy that we have ever had and it is mostly working. ' +
  'Software is eating the world but the world is starting to develop antibodies and opinions about that. ' +
  'There are only two hard things in computer science cache invalidation naming things and off-by-one errors. ' +
  'Any sufficiently advanced technology is indistinguishable from magic to those who did not write it. ' +
  'The best code is no code at all because code is a liability not an asset by default until proven otherwise. ' +
  'Debugging is twice as hard as writing the code so if you write the code as cleverly as you can you are by definition not smart enough to debug it. ' +
  'A distributed system is one where the failure of a computer you did not even know existed can render your own computer unusable. ' +
  'Premature optimization is the root of all evil but late optimization is the source of much frustration. ' +
  'The most dangerous phrase in any language is we have always done it this way especially in software. ' +
  'Open source is not charity it is enlightened self-interest expressed through shared infrastructure. ' +
  'Every abstraction is a lie we tell ourselves to manage complexity and some lies are more useful than others. ' +
  'Latency is not just a performance metric it is a user experience metric and users feel every millisecond.',

  'We know more about the surface of Mars than we do about the deepest trenches of our own ocean floor. ' +
  'The forest remembers everything. Trees communicate through fungal networks older than most civilizations. ' +
  'A single teaspoon of healthy soil contains more living organisms than there are people on Earth right now. ' +
  'Migration is one of the great acts of faith in nature flying thousands of miles to a place never seen before. ' +
  'The ocean produces more than half the oxygen we breathe yet we treat it like an infinite dumping ground. ' +
  'Wolves change rivers. Their reintroduction to Yellowstone altered the course of streams through fear alone. ' +
  'Bioluminescence is the ocean writing in light and we are only beginning to learn to read its vocabulary. ' +
  'A murmuration of starlings is ten thousand individual decisions that look like one fluid thought from outside. ' +
  'Coral reefs cover less than one percent of the ocean floor but support twenty five percent of all marine life. ' +
  'The Amazon river discharges so much freshwater that you can drink from the Atlantic Ocean far out at sea. ' +
  'Evolution has no foresight no goal no plan it is just differential reproduction repeated billions of times. ' +
  'Plants invented warfare long before animals did. Chemical signals thorns toxins territory all older than teeth.',
]

function pickSource(): string[] {
  const text = SOURCES[Math.floor(Math.random() * SOURCES.length)]!
  return text.replace(/-/g, ' ').split(/\s+/).filter(Boolean)
}

let SOURCE: string[] = pickSource()
let WORD_HUES = SOURCE.map((_, i) => [28, 165, 52, 270, 195, 340, 80][i % 7]!)

type Brick = {
  id: number
  text: string
  x: number; y: number
  w: number
  hue: number
  alive: boolean
}

type Particle = {
  ch: string
  x: number; y: number
  vx: number; vy: number
  alpha: number
  hue: number
  size: number
}

type PowerUp = {
  label: string
  kind: 'wide' | 'slow' | 'multi' | 'fire'
  x: number; y: number; vy: number
  alive: boolean
  caught: boolean
}

type Ball = { x: number; y: number; vx: number; vy: number; fire: boolean }

const BG_FONT      = `12px ${MONO}`
const GLYPH_POOL   = 'アイウエオカキクケコサシスセソタチツテトナニヌネノ0123456789ABCDEFGH!@#$%&?'
const REPULSE_R    = 88
const REPULSE_R2   = REPULSE_R * REPULSE_R
const REPULSE_F    = 7
const SPRING_K     = 0.09
const DAMP         = 0.75
const DIM_COLOR    = 'rgba(20,110,40,0.28)'

let bgCW = 10, bgRH = 15
let bgCols = 0, bgRows = 0, bgN = 0

let bgCh!: string[]
let bgBx!: Float32Array, bgBy!: Float32Array
let bgOx!: Float32Array, bgOy!: Float32Array
let bgVx!: Float32Array, bgVy!: Float32Array

let bgActive: number[] = []
let bgInActive!: Uint8Array

let bgFrame = 0
let bgTouchedFrame!: Uint32Array

let bgBucketW = 1, bgBucketH = 1
let bgBuckets: number[][] = []

let bgOff!: HTMLCanvasElement

function rndGlyph(): string { return GLYPH_POOL[Math.floor(Math.random() * GLYPH_POOL.length)]! }

function buildMatrix() {
  const prepared = prepareWithSegments('A', BG_FONT)
  const P = prepared as unknown as { widths: number[] }
  bgCW = Math.ceil(P.widths[0] ?? 8)
  bgRH = 15

  bgCols = Math.ceil(W / bgCW) + 1
  bgRows = Math.ceil(H / bgRH) + 1
  bgN    = bgCols * bgRows

  bgCh           = Array.from({ length: bgN }, rndGlyph)
  bgBx           = new Float32Array(bgN)
  bgBy           = new Float32Array(bgN)
  bgOx           = new Float32Array(bgN)
  bgOy           = new Float32Array(bgN)
  bgVx           = new Float32Array(bgN)
  bgVy           = new Float32Array(bgN)
  bgInActive     = new Uint8Array(bgN)
  bgTouchedFrame = new Uint32Array(bgN)
  bgActive       = []
  bgFrame        = 0

  for (let r = 0; r < bgRows; r++) {
    for (let c = 0; c < bgCols; c++) {
      const i = r * bgCols + c
      bgBx[i] = c * bgCW
      bgBy[i] = r * bgRH
    }
  }

  bgBucketW = Math.ceil(W / REPULSE_R) + 1
  bgBucketH = Math.ceil(H / REPULSE_R) + 1
  bgBuckets = Array.from({ length: bgBucketW * bgBucketH }, () => [])
  for (let i = 0; i < bgN; i++) {
    const bc = Math.floor(bgBx[i]! / REPULSE_R)
    const br = Math.floor(bgBy[i]! / REPULSE_R)
    bgBuckets[bc + br * bgBucketW]?.push(i)
  }

  bgOff = document.createElement('canvas')
  bgOff.width = W; bgOff.height = H
  const offCtx = bgOff.getContext('2d')!
  offCtx.font = BG_FONT
  offCtx.textBaseline = 'top'
  offCtx.fillStyle = DIM_COLOR
  for (let i = 0; i < bgN; i++) offCtx.fillText(bgCh[i]!, bgBx[i]!, bgBy[i]!)
}

function updateMatrix() {
  bgFrame++

  for (const ball of balls) {
    const minBC = Math.max(0, Math.floor((ball.x - REPULSE_R) / REPULSE_R))
    const maxBC = Math.min(bgBucketW - 1, Math.floor((ball.x + REPULSE_R) / REPULSE_R))
    const minBR = Math.max(0, Math.floor((ball.y - REPULSE_R) / REPULSE_R))
    const maxBR = Math.min(bgBucketH - 1, Math.floor((ball.y + REPULSE_R) / REPULSE_R))
    for (let br = minBR; br <= maxBR; br++) {
      for (let bc = minBC; bc <= maxBC; bc++) {
        const bucket = bgBuckets[bc + br * bgBucketW]
        if (!bucket) continue
        for (let bi = 0; bi < bucket.length; bi++) {
          const i  = bucket[bi]!
          const dx = (bgBx[i]! + bgOx[i]!) - ball.x
          const dy = (bgBy[i]! + bgOy[i]!) - ball.y
          const d2 = dx * dx + dy * dy
          if (d2 < REPULSE_R2 && d2 > 1) {
            const dist = Math.sqrt(d2)
            const str  = (1 - dist / REPULSE_R) * REPULSE_F
            bgVx[i]! += (dx / dist) * str
            bgVy[i]! += (dy / dist) * str
          }
          // Frame-counter touch: no Set allocation
          if (bgTouchedFrame[i] !== bgFrame) {
            bgTouchedFrame[i] = bgFrame
            if (!bgInActive[i]) { bgInActive[i] = 1; bgActive.push(i) }
          }
        }
      }
    }
  }

  let alive = 0
  for (let ai = 0; ai < bgActive.length; ai++) {
    const i = bgActive[ai]!
    bgVx[i]! = (bgVx[i]! - SPRING_K * bgOx[i]!) * DAMP
    bgVy[i]! = (bgVy[i]! - SPRING_K * bgOy[i]!) * DAMP
    bgOx[i]! += bgVx[i]!
    bgOy[i]! += bgVy[i]!
    if (bgTouchedFrame[i] !== bgFrame &&
        Math.abs(bgOx[i]!) < 0.05 && Math.abs(bgVx[i]!) < 0.05 &&
        Math.abs(bgOy[i]!) < 0.05 && Math.abs(bgVy[i]!) < 0.05) {
      bgOx[i] = bgOy[i] = bgVx[i] = bgVy[i] = 0
      bgInActive[i] = 0
    } else {
      bgActive[alive++] = i
    }
  }
  bgActive.length = alive
}

function drawMatrix() {
  ctx.drawImage(bgOff, 0, 0)

  if (!bgActive.length) return

  ctx.save()
  ctx.font = BG_FONT
  ctx.textBaseline = 'top'

  ctx.fillStyle = '#100e0b'
  for (let ai = 0; ai < bgActive.length; ai++) {
    const i = bgActive[ai]!
    if (Math.abs(bgOx[i]!) < 0.5 && Math.abs(bgOy[i]!) < 0.5) continue
    ctx.fillRect(bgBx[i]!, bgBy[i]!, bgCW, bgRH)
  }
  ctx.fillStyle = DIM_COLOR
  for (let ai = 0; ai < bgActive.length; ai++) {
    const i = bgActive[ai]!
    if (Math.abs(bgOx[i]!) < 0.5 && Math.abs(bgOy[i]!) < 0.5) continue
    ctx.fillText(bgCh[i]!, bgBx[i]! + bgOx[i]!, bgBy[i]! + bgOy[i]!)
  }

  ctx.restore()
}

let W = 0, H = 0
let bricks: Brick[]       = []
let particles: Particle[] = []
let powerUps: PowerUp[]   = []
let balls: Ball[]         = []
let paddleX = 0, paddleW = 0, paddleY = 0
let paddleBaseW = 0
let score = 0, lives = 3, mouseX = -1, usingKeyboard = false
const keys = new Set<string>()
let gameOver = false, won = false
let launched = false
let slowTimer = 0, widenTimer = 0
let reflowDirty = false   
let survivingIds: number[] = SOURCE.map((_, i) => i)

function reflow() {
  const words = survivingIds.map(id => SOURCE[id]!)
  if (!words.length) return

  const text = words.join(' ')
  const prepared = prepareWithSegments(text, BODY)
  const P = prepared as unknown as { segments: string[]; widths: number[]; kinds: string[] }
  const { lines } = layoutWithLines(prepared, W - PAD_X * 2, LH)

  const strip = (s: string) => s.replace(/[.,!?;:'"]+$/, '')

  const queue = survivingIds.map(id => bricks.find(b => b.id === id)!).filter(Boolean)
  let qi = 0

  for (let li = 0; li < lines.length; li++) {
    const line = lines[li]!
    const next = lines[li + 1]
    const lineY = TOP + (li + 1) * LH
    const endSi = next ? next.start.segmentIndex : P.segments.length
    let x = PAD_X
    for (let si = line.start.segmentIndex; si < endSi; si++) {
      if (si >= P.segments.length) break
      const kind = P.kinds[si]!
      const w    = P.widths[si]!
      if (kind === 'text' && qi < queue.length) {
        const b = queue[qi]!
        if (strip(P.segments[si]!) === strip(b.text) || true) {
          b.x = x; b.y = lineY; b.w = w
          qi++
        }
      }
      x += w
    }
  }
}

function buildBricks() {
  bricks = survivingIds.map(id => ({
    id, text: SOURCE[id]!, x: 0, y: 0, w: 0,
    hue: WORD_HUES[id]!, alive: true,
  }))
  reflow()
}

function spawnParticles(b: Brick) {
  const chars = [...b.text]
  const charW = b.w / chars.length
  for (let i = 0; i < chars.length; i++) {
    particles.push({
      ch:    chars[i]!,
      x:     b.x + i * charW + charW / 2,
      y:     b.y,
      vx:    (Math.random() - 0.5) * 6,
      vy:    -(Math.random() * 3 + 1),
      alpha: 1,
      hue:   b.hue,
      size:  14 + Math.random() * 4,
    })
  }
}

const PU_DEFS: Array<{ label: string; kind: PowerUp['kind'] }> = [
  { label: '[WIDE]',  kind: 'wide'  },
  { label: '[SLOW]',  kind: 'slow'  },
  { label: '[MULTI]', kind: 'multi' },
  { label: '[FIRE]',  kind: 'fire'  },
]

function maybeDrop(b: Brick) {
  if (Math.random() > 0.22) return
  const def = PU_DEFS[Math.floor(Math.random() * PU_DEFS.length)]!
  powerUps.push({ ...def, x: b.x + b.w / 2, y: b.y, vy: 1.6, alive: true, caught: false })
}

function applyPowerUp(kind: PowerUp['kind']) {
  if (kind === 'wide') {
    widenTimer = 12
    paddleW = Math.min(paddleBaseW * 2, W * 0.45)
  } else if (kind === 'slow') {
    slowTimer = 8
  } else if (kind === 'multi') {
    const slots = Math.max(0, 8 - balls.length)
    const extra = balls.slice(0, slots).map(ball => ({
      ...ball,
      vx: ball.vx * Math.cos(0.4) - ball.vy * Math.sin(0.4),
      vy: ball.vx * Math.sin(0.4) + ball.vy * Math.cos(0.4),
    }))
    balls.push(...extra)
  } else if (kind === 'fire') {
    for (const ball of balls) ball.fire = true
  }
}

function clamp(v: number, lo: number, hi: number) { return v < lo ? lo : v > hi ? hi : v }

function init() {
  W = canvas.width  = window.innerWidth
  H = canvas.height = window.innerHeight
  if (mouseX < 0) mouseX = W / 2
  paddleBaseW = clamp(W * 0.14, 100, 180)
  paddleW = paddleBaseW
  paddleY = H - 52
  paddleX = W / 2 - paddleW / 2
  SOURCE = pickSource()
  WORD_HUES = SOURCE.map((_, i) => [28, 165, 52, 270, 195, 340, 80][i % 7]!)
  survivingIds = SOURCE.map((_, i) => i)
  score = 0; lives = 3; gameOver = false; won = false
  launched = false; slowTimer = 0; widenTimer = 0
  particles = []; powerUps = []; balls = []
  buildBricks()
  buildMatrix()
  spawnBall()
}

function spawnBall() {
  balls.push({ x: paddleX + paddleW / 2, y: paddleY - BALL_R - 2, vx: 0, vy: 0, fire: false })
}

window.addEventListener('resize', () => {
  W = canvas.width  = window.innerWidth
  H = canvas.height = window.innerHeight
  paddleBaseW = clamp(W * 0.14, 100, 180)
  if (widenTimer <= 0) paddleW = paddleBaseW
  paddleY = H - 52
  paddleX = clamp(paddleX, 0, W - paddleW)
  buildBricks()
  buildMatrix()
  if (!launched) syncIdleBalls()
})
window.addEventListener('mousemove', e => { mouseX = e.clientX; usingKeyboard = false })
window.addEventListener('touchmove', e => { e.preventDefault(); mouseX = e.touches[0]!.clientX }, { passive: false })
window.addEventListener('touchstart', () => { if (!launched && !gameOver && !won) doLaunch() }, { passive: true })
window.addEventListener('keydown', e => {
  keys.add(e.key)
  if (e.key === ' ') { e.preventDefault(); if (!launched && !gameOver && !won) doLaunch() }
  if ((e.key === 'r' || e.key === 'R') && (gameOver || won)) init()
})
window.addEventListener('keyup', e => keys.delete(e.key))
window.addEventListener('click', () => { if (gameOver || won) { init(); return }; if (!launched) doLaunch() })

const BALL_SPEED_INIT = 3.5
const BALL_SPEED_MAX  = 6

function doLaunch() {
  launched = true
  for (const ball of balls) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 0.7
    ball.vx = Math.cos(a) * BALL_SPEED_INIT
    ball.vy = Math.sin(a) * BALL_SPEED_INIT
  }
}

function syncIdleBalls() {
  for (const ball of balls) {
    ball.x = paddleX + paddleW / 2
    ball.y = paddleY - BALL_R - 2
  }
}

function update() {
  if (gameOver || won) return

  if (slowTimer  > 0) slowTimer  = Math.max(0, slowTimer  - 1/60)
  if (widenTimer > 0) {
    widenTimer = Math.max(0, widenTimer - 1/60)
    if (widenTimer <= 0) paddleW = paddleBaseW
  }

  const kLeft  = keys.has('ArrowLeft')  || keys.has('a') || keys.has('A')
  const kRight = keys.has('ArrowRight') || keys.has('d') || keys.has('D')
  if (kLeft || kRight) {
    usingKeyboard = true
    paddleX = clamp(paddleX + (kLeft ? -14 : 14), 0, W - paddleW)
  } else if (!usingKeyboard && mouseX >= 0) {
    paddleX = clamp(mouseX - paddleW / 2, 0, W - paddleW)
  }

  if (!launched) { syncIdleBalls(); return }

  for (const p of particles) {
    p.vy += 0.22; p.x += p.vx; p.y += p.vy; p.vx *= 0.97; p.alpha -= 0.018
  }
  particles = particles.filter(p => p.alpha > 0 && p.y < H + 40)

  for (const pu of powerUps) {
    if (!pu.alive) continue
    pu.y += pu.vy
    if (pu.y > paddleY - 6 && pu.y < paddleY + PADDLE_H + 12
      && pu.x > paddleX && pu.x < paddleX + paddleW) {
      pu.alive = false; pu.caught = true; applyPowerUp(pu.kind)
    }
    if (pu.y > H) pu.alive = false
  }

  const spd = slowTimer > 0 ? 0.45 : 1
  const deadBalls: Ball[] = []

  for (const ball of balls) {
    ball.x += ball.vx * spd; ball.y += ball.vy * spd

    if (ball.x - BALL_R < 0)   { ball.x = BALL_R;     ball.vx =  Math.abs(ball.vx) }
    if (ball.x + BALL_R > W)   { ball.x = W - BALL_R; ball.vx = -Math.abs(ball.vx) }
    if (ball.y - BALL_R < TOP) { ball.y = TOP + BALL_R; ball.vy = Math.abs(ball.vy) }

    if (ball.vy > 0
      && ball.y + BALL_R >= paddleY && ball.y - BALL_R <= paddleY + PADDLE_H
      && ball.x > paddleX - 4 && ball.x < paddleX + paddleW + 4) {
      ball.y = paddleY - BALL_R
      const rel = (ball.x - (paddleX + paddleW / 2)) / (paddleW / 2)
      const s   = Math.min(Math.hypot(ball.vx, ball.vy), BALL_SPEED_MAX)
      ball.vx = clamp(rel * s, -BALL_SPEED_MAX, BALL_SPEED_MAX)
      ball.vy = -Math.abs(s); ball.fire = false
    }

    if (ball.y > H + BALL_R) { deadBalls.push(ball); continue }

    for (const b of bricks) {
      if (!b.alive) continue
      const hx = b.x - 2, hy = b.y - LH + 4, hw = b.w + 4, hh = LH - 2
      if (ball.x + BALL_R > hx && ball.x - BALL_R < hx + hw
        && ball.y + BALL_R > hy && ball.y - BALL_R < hy + hh) {
        b.alive = false
        score += Math.max(5, b.text.length * 4)
        spawnParticles(b); maybeDrop(b)
        survivingIds = survivingIds.filter(id => id !== b.id)
        reflowDirty = true   
        if (!ball.fire) {
          const ol = ball.x + BALL_R - hx, or_ = hx + hw - (ball.x - BALL_R)
          const ot = ball.y + BALL_R - hy, ob_ = hy + hh - (ball.y - BALL_R)
          if (Math.min(ol, or_) < Math.min(ot, ob_)) ball.vx *= -1; else ball.vy *= -1
        }
        break
      }
    }
  }

  if (reflowDirty) { reflowDirty = false; reflow() }

  updateMatrix()

  if (particles.length > 120) particles.splice(0, particles.length - 120)

  for (const d of deadBalls) balls.splice(balls.indexOf(d), 1)
  if (balls.length === 0) {
    lives--
    if (lives <= 0) { gameOver = true; return }
    launched = false; spawnBall()
  }

  if (survivingIds.length === 0) won = true
}

function draw() {
  ctx.fillStyle = '#100e0b'; ctx.fillRect(0, 0, W, H)
  drawMatrix()
  drawBricks(); drawParticles(); drawPowerUps()
  for (const ball of balls) drawBall(ball)
  drawPaddle(); drawHUD()
  if (gameOver || won) drawOverlay()
}

function drawBricks() {
  ctx.save(); ctx.font = BODY; ctx.textBaseline = 'alphabetic'
  for (const b of bricks) {
    if (!b.alive) continue
    ctx.fillStyle = `hsl(${b.hue},72%,70%)`
    ctx.fillText(b.text, b.x, b.y)
  }
  ctx.restore()
}

function drawParticles() {
  if (!particles.length) return
  ctx.save(); ctx.textBaseline = 'alphabetic'
  const sorted = particles.slice().sort((a, b) => Math.round(a.size) - Math.round(b.size))
  let lastSize = -1
  for (const p of sorted) {
    const sz = Math.round(p.size)
    if (sz !== lastSize) { ctx.font = `bold ${sz}px ${FF}`; lastSize = sz }
    ctx.globalAlpha = clamp(p.alpha, 0, 1)
    ctx.fillStyle = `hsl(${p.hue},80%,75%)`
    ctx.fillText(p.ch, p.x, p.y)
  }
  ctx.globalAlpha = 1; ctx.restore()
}

function drawPowerUps() {
  ctx.save(); ctx.font = `bold 12px ${MONO}`; ctx.textBaseline = 'middle'
  const cols: Record<PowerUp['kind'], string> = { wide: '#f4a261', slow: '#2ec4b6', multi: '#c77dff', fire: '#e07a5f' }
  for (const pu of powerUps) {
    if (!pu.alive) continue
    const c = cols[pu.kind]
    ctx.fillStyle = c; ctx.shadowColor = c; ctx.shadowBlur = 12
    ctx.fillText(pu.label, pu.x - ctx.measureText(pu.label).width / 2, pu.y)
  }
  ctx.shadowBlur = 0; ctx.restore()
}

function drawBall(ball: Ball) {
  ctx.save()
  ctx.shadowColor = ball.fire ? 'rgba(255,100,50,0.9)' : 'rgba(255,240,200,0.9)'
  ctx.shadowBlur  = ball.fire ? 14 : 10
  ctx.fillStyle   = ball.fire ? '#ff7043' : '#fff8ee'
  ctx.beginPath(); ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2); ctx.fill()
  ctx.restore()
}

function drawPaddle() {
  ctx.save()
  const col = widenTimer > 0 ? 'rgba(244,162,97,0.9)' : 'rgba(255,240,200,0.88)'
  ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 14
  ctx.beginPath(); ctx.roundRect(paddleX, paddleY, paddleW, PADDLE_H, 5); ctx.fill()
  if (!launched && Math.floor(Date.now() / 600) % 2 === 0) {
    ctx.font = `bold 10px ${MONO}`; ctx.textBaseline = 'bottom'
    ctx.fillStyle = 'rgba(220,200,170,0.5)'; ctx.shadowBlur = 0
    const lbl = 'SPACE OR CLICK TO LAUNCH'
    ctx.fillText(lbl, paddleX + paddleW / 2 - ctx.measureText(lbl).width / 2, paddleY - 10)
  }
  ctx.restore()
}

function drawHUD() {
  ctx.fillStyle = 'rgba(10,9,7,0.97)'; ctx.fillRect(0, 0, W, TOP - 2)
  ctx.strokeStyle = 'rgba(255,220,150,0.13)'; ctx.lineWidth = 1
  ctx.beginPath(); ctx.moveTo(0, TOP - 2); ctx.lineTo(W, TOP - 2); ctx.stroke()
  ctx.save(); ctx.font = HUD; ctx.textBaseline = 'middle'
  const mid = (TOP - 2) / 2
  ctx.fillStyle = 'rgba(255,228,150,0.9)'; ctx.fillText('PRETEXT  BREAKER', PAD_X, mid - 8)
  const pw: string[] = []
  if (slowTimer  > 0) pw.push(`SLOW ${Math.ceil(slowTimer)}s`)
  if (widenTimer > 0) pw.push(`WIDE ${Math.ceil(widenTimer)}s`)
  if (balls.some(b => b.fire)) pw.push('FIRE')
  ctx.fillStyle = pw.length ? 'rgba(46,196,182,0.9)' : 'rgba(150,140,125,0.4)'
  ctx.fillText(pw.length ? pw.join('  ') : '—', PAD_X, mid + 10)
  ctx.textAlign = 'right'
  ctx.fillStyle = 'rgba(255,228,150,0.9)'
  ctx.fillText(`SCORE  ${String(score).padStart(5, '0')}`, W - PAD_X, mid - 8)
  ctx.fillStyle = 'rgba(200,120,90,0.85)'
  ctx.fillText('♥'.repeat(clamp(lives, 0, 5)) + `  ${survivingIds.length} words`, W - PAD_X, mid + 10)
  ctx.restore()
}

function drawOverlay() {
  ctx.fillStyle = 'rgba(10,9,7,0.87)'; ctx.fillRect(0, 0, W, H)
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.font = `bold 44px ${FF}`
  const col = won ? 'rgba(160,230,140,0.95)' : 'rgba(230,110,80,0.95)'
  ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 26
  ctx.fillText(won ? 'The text is free.' : 'Game over.', W / 2, H / 2 - 28)
  ctx.font = `bold 12px ${MONO}`; ctx.shadowBlur = 0
  ctx.fillStyle = 'rgba(200,185,160,0.5)'
  ctx.fillText(`SCORE  ${score}   ·   CLICK OR R TO RESTART`, W / 2, H / 2 + 26)
  ctx.restore()
}

function tick() { update(); draw(); requestAnimationFrame(tick) }
document.fonts.ready.then(() => { init(); requestAnimationFrame(tick) })
