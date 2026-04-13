import { Controller } from "@hotwired/stimulus"
import { HIGHLIGHT_DURATION, SWIPE_THRESHOLD } from "game/config"
import { bestTile, createInitialBoard, isGameOver, moveBoard } from "game/board"
import { loadHighScore, saveHighScore } from "game/storage"

const KEY_TO_DIRECTION = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  w: "up",
  a: "left",
  s: "down",
  d: "right",
  W: "up",
  A: "left",
  S: "down",
  D: "right"
}

export default class extends Controller {
  static targets = [
    "board",
    "dialog",
    "dialogHighScore",
    "dialogScore",
    "highScore",
    "playScreen",
    "score",
    "startScreen",
    "status",
    "titleHighScore"
  ]

  connect() {
    this.highScore = loadHighScore()
    this.gameStarted = false
    this.gameOver = false
    this.scoreValue = 0
    this.boardState = createInitialBoard()
    this.highlightedCells = new Set()
    this.locked = false
    this.touchStart = null

    this.touchStartListener = this.captureTouchStart.bind(this)
    this.touchEndListener = this.captureTouchEnd.bind(this)
    this.boardTarget.addEventListener("touchstart", this.touchStartListener, { passive: true })
    this.boardTarget.addEventListener("touchend", this.touchEndListener, { passive: true })

    this.render()
  }

  disconnect() {
    this.boardTarget.removeEventListener("touchstart", this.touchStartListener)
    this.boardTarget.removeEventListener("touchend", this.touchEndListener)
    window.clearTimeout(this.unlockTimer)
    window.clearTimeout(this.highlightTimer)
  }

  startGame() {
    this.beginNewGame()
    this.announce("Game started.")
  }

  restartGame() {
    this.beginNewGame()
    this.announce("New run started.")
  }

  returnToTitle() {
    window.clearTimeout(this.unlockTimer)
    window.clearTimeout(this.highlightTimer)
    this.gameStarted = false
    this.gameOver = false
    this.hideDialog()
    this.highlightedCells = new Set()
    this.locked = false
    this.render()
    this.announce("Returned to title screen.")
  }

  moveFromButton(event) {
    const { direction } = event.currentTarget.dataset
    this.requestMove(direction)
  }

  handleKeydown(event) {
    const direction = KEY_TO_DIRECTION[event.key]

    if (!direction) {
      return
    }

    if ([ "INPUT", "TEXTAREA", "SELECT", "BUTTON" ].includes(event.target.tagName)) {
      return
    }

    event.preventDefault()
    this.requestMove(direction)
  }

  requestMove(direction) {
    if (!this.gameStarted || this.gameOver || this.locked) {
      return
    }

    const result = moveBoard(this.boardState, direction)

    if (!result.moved) {
      this.announce("That move does not change the board.")
      return
    }

    this.boardState = result.board
    this.scoreValue += result.scoreGained
    this.highlightedCells = new Set(result.changedCells)
    this.locked = true

    this.updateHighScore()
    this.gameOver = isGameOver(this.boardState)
    this.render()

    window.clearTimeout(this.highlightTimer)
    this.highlightTimer = window.setTimeout(() => {
      this.highlightedCells = new Set()
      this.renderBoard()
    }, HIGHLIGHT_DURATION)

    window.clearTimeout(this.unlockTimer)
    this.unlockTimer = window.setTimeout(() => {
      this.locked = false
    }, HIGHLIGHT_DURATION)

    if (this.gameOver) {
      this.showDialog()
      this.announce(`Game over. Final score ${this.scoreValue}.`)
      return
    }

    const actionText = result.scoreGained > 0 ? `Merged score +${result.scoreGained}.` : "Moved tiles."
    const spawnedText = result.spawnedTile ? ` New tile ${result.spawnedTile.value}.` : ""
    this.announce(`${actionText}${spawnedText}`)
  }

  beginNewGame() {
    window.clearTimeout(this.unlockTimer)
    window.clearTimeout(this.highlightTimer)
    this.gameStarted = true
    this.gameOver = false
    this.scoreValue = 0
    this.boardState = createInitialBoard()
    this.highlightedCells = new Set()
    this.locked = false
    this.hideDialog()
    this.render()
  }

  updateHighScore() {
    if (this.scoreValue <= this.highScore) {
      return
    }

    this.highScore = this.scoreValue
    saveHighScore(this.highScore)
  }

  render() {
    this.startScreenTarget.classList.toggle("is-active", !this.gameStarted)
    this.playScreenTarget.classList.toggle("is-active", this.gameStarted)

    this.scoreTarget.textContent = this.scoreValue
    this.highScoreTarget.textContent = this.highScore
    this.titleHighScoreTarget.textContent = this.highScore
    this.dialogScoreTarget.textContent = this.scoreValue
    this.dialogHighScoreTarget.textContent = this.highScore

    this.renderBoard()
  }

  renderBoard() {
    const fragment = document.createDocumentFragment()

    this.boardState.forEach((row, rowIndex) => {
      row.forEach((value, columnIndex) => {
        const cell = document.createElement("div")
        cell.className = "merge-puzzle__cell"

        if (value !== null) {
          const tile = document.createElement("div")
          const { background, color, shadow } = tilePalette(value)

          tile.className = "merge-puzzle__tile"
          tile.dataset.value = String(value)
          tile.style.setProperty("--tile-bg", background)
          tile.style.setProperty("--tile-color", color)
          tile.style.setProperty("--tile-shadow", shadow)
          tile.textContent = value

          if (this.highlightedCells.has(`${rowIndex}:${columnIndex}`)) {
            tile.classList.add("is-active")
          }

          cell.appendChild(tile)
        }

        fragment.appendChild(cell)
      })
    })

    this.boardTarget.replaceChildren(fragment)
    this.boardTarget.setAttribute("aria-label", `Board state. Best tile ${bestTile(this.boardState)}.`)
  }

  showDialog() {
    this.dialogTarget.hidden = false
  }

  hideDialog() {
    this.dialogTarget.hidden = true
  }

  announce(message) {
    this.statusTarget.textContent = message
  }

  captureTouchStart(event) {
    if (!this.gameStarted || this.gameOver) {
      return
    }

    const [ touch ] = event.changedTouches
    this.touchStart = { x: touch.clientX, y: touch.clientY }
  }

  captureTouchEnd(event) {
    if (!this.touchStart || !this.gameStarted || this.gameOver) {
      this.touchStart = null
      return
    }

    const [ touch ] = event.changedTouches
    const deltaX = touch.clientX - this.touchStart.x
    const deltaY = touch.clientY - this.touchStart.y
    this.touchStart = null

    if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < SWIPE_THRESHOLD) {
      return
    }

    const direction = Math.abs(deltaX) > Math.abs(deltaY)
      ? (deltaX > 0 ? "right" : "left")
      : (deltaY > 0 ? "down" : "up")

    this.requestMove(direction)
  }
}

function tilePalette(value) {
  const level = Math.max(1, Math.log2(value) - 1)
  const hue = (34 + (level * 19)) % 360
  const saturation = Math.min(85, 56 + level * 3)
  const lightness = Math.max(32, 78 - level * 5)

  return {
    background: `hsl(${hue} ${saturation}% ${lightness}%)`,
    color: lightness < 55 ? "hsl(38 35% 96%)" : "hsl(192 28% 18%)",
    shadow: `0 18px 32px hsla(${hue} 70% 25% / 0.22)`
  }
}
