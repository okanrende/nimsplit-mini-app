import confetti from 'canvas-confetti'

export function fireSettleConfetti() {
  const colors = ['#0582CA', '#E9B213', '#21BCA5', '#FFFFFF']
  confetti({
    particleCount: 90,
    spread: 70,
    origin: { y: 0.7 },
    colors,
  })
  window.setTimeout(() => {
    confetti({
      particleCount: 50,
      angle: 60,
      spread: 55,
      origin: { x: 0, y: 0.65 },
      colors,
    })
    confetti({
      particleCount: 50,
      angle: 120,
      spread: 55,
      origin: { x: 1, y: 0.65 },
      colors,
    })
  }, 180)
}
