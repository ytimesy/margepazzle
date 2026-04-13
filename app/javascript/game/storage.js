import { HIGH_SCORE_STORAGE_KEY } from "game/config"

export function loadHighScore() {
  try {
    const storedValue = window.localStorage.getItem(HIGH_SCORE_STORAGE_KEY)
    const parsedValue = Number.parseInt(storedValue, 10)

    return Number.isNaN(parsedValue) ? 0 : parsedValue
  } catch (_error) {
    return 0
  }
}

export function saveHighScore(score) {
  try {
    window.localStorage.setItem(HIGH_SCORE_STORAGE_KEY, String(score))
  } catch (_error) {
    // Keep the game playable even when localStorage is unavailable.
  }
}
