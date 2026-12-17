export class ActionRateLimiter {
  private timestamps = new Map<string, number[]>()
  private readonly maxActions: number
  private readonly windowMs: number

  constructor(maxActions: number = 5, windowMs: number = 60_000) {
    this.maxActions = maxActions
    this.windowMs = windowMs
  }

  allow(key: string, nowMs: number = Date.now()): boolean {
    const recent = (this.timestamps.get(key) ?? []).filter((t) => nowMs - t < this.windowMs)
    if (recent.length >= this.maxActions) {
      this.timestamps.set(key, recent)
      return false
    }
    recent.push(nowMs)
    this.timestamps.set(key, recent)
    return true
  }
}
