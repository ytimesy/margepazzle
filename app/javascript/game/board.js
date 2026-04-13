import { BOARD_SIZE, INITIAL_TILE_COUNT } from "game/config"

const DIRECTIONS = [ "up", "down", "left", "right" ]

export function createEmptyBoard() {
  return Array.from({ length: BOARD_SIZE }, () => Array.from({ length: BOARD_SIZE }, () => null))
}

export function createInitialBoard(randomFn = Math.random) {
  let board = createEmptyBoard()

  for (let index = 0; index < INITIAL_TILE_COUNT; index += 1) {
    board = addRandomTile(board, randomFn).board
  }

  return board
}

export function moveBoard(board, direction, randomFn = Math.random) {
  if (!DIRECTIONS.includes(direction)) {
    return { board, moved: false, scoreGained: 0, changedCells: [], spawnedTile: null }
  }

  const shiftedBoard = shiftBoard(board, direction)

  if (boardsEqual(board, shiftedBoard.board)) {
    return { board, moved: false, scoreGained: 0, changedCells: [], spawnedTile: null }
  }

  const spawnResult = addRandomTile(shiftedBoard.board, randomFn)

  return {
    board: spawnResult.board,
    moved: true,
    scoreGained: shiftedBoard.scoreGained,
    changedCells: diffCells(board, spawnResult.board),
    spawnedTile: spawnResult.position ? { ...spawnResult.position, value: spawnResult.value } : null
  }
}

export function isGameOver(board) {
  if (getEmptyCells(board).length > 0) {
    return false
  }

  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let column = 0; column < BOARD_SIZE; column += 1) {
      const currentValue = board[row][column]

      if (row < BOARD_SIZE - 1 && currentValue === board[row + 1][column]) {
        return false
      }

      if (column < BOARD_SIZE - 1 && currentValue === board[row][column + 1]) {
        return false
      }
    }
  }

  return true
}

export function bestTile(board) {
  return board.flat().reduce((highestValue, tileValue) => Math.max(highestValue, tileValue || 0), 0)
}

function shiftBoard(board, direction) {
  const orientedBoard = orientBoard(board, direction)
  let scoreGained = 0

  const shiftedRows = orientedBoard.map((row) => {
    const result = shiftRow(row)
    scoreGained += result.scoreGained
    return result.row
  })

  return {
    board: restoreBoard(shiftedRows, direction),
    scoreGained
  }
}

function shiftRow(row) {
  const compacted = row.filter((value) => value !== null)
  const merged = []
  let scoreGained = 0

  for (let index = 0; index < compacted.length; index += 1) {
    const currentValue = compacted[index]
    const nextValue = compacted[index + 1]

    if (currentValue === nextValue) {
      const mergedValue = currentValue * 2
      merged.push(mergedValue)
      scoreGained += mergedValue
      index += 1
    } else {
      merged.push(currentValue)
    }
  }

  while (merged.length < BOARD_SIZE) {
    merged.push(null)
  }

  return { row: merged, scoreGained }
}

function orientBoard(board, direction) {
  switch (direction) {
    case "left":
      return cloneBoard(board)
    case "right":
      return cloneBoard(board).map((row) => row.reverse())
    case "up":
      return transpose(board)
    case "down":
      return transpose(board).map((row) => row.reverse())
    default:
      return cloneBoard(board)
  }
}

function restoreBoard(board, direction) {
  switch (direction) {
    case "left":
      return cloneBoard(board)
    case "right":
      return cloneBoard(board).map((row) => row.reverse())
    case "up":
      return transpose(board)
    case "down":
      return transpose(board.map((row) => [ ...row ].reverse()))
    default:
      return cloneBoard(board)
  }
}

function transpose(board) {
  return board[0].map((_, columnIndex) => board.map((row) => row[columnIndex]))
}

function addRandomTile(board, randomFn = Math.random) {
  const nextBoard = cloneBoard(board)
  const emptyCells = getEmptyCells(nextBoard)

  if (emptyCells.length === 0) {
    return { board: nextBoard, position: null, value: null }
  }

  const position = emptyCells[Math.floor(randomFn() * emptyCells.length)]
  const value = randomFn() < 0.9 ? 2 : 4
  nextBoard[position.row][position.column] = value

  return { board: nextBoard, position, value }
}

function getEmptyCells(board) {
  const emptyCells = []

  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let column = 0; column < BOARD_SIZE; column += 1) {
      if (board[row][column] === null) {
        emptyCells.push({ row, column })
      }
    }
  }

  return emptyCells
}

function diffCells(previousBoard, nextBoard) {
  const changedCells = []

  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let column = 0; column < BOARD_SIZE; column += 1) {
      if (previousBoard[row][column] !== nextBoard[row][column]) {
        changedCells.push(cellKey(row, column))
      }
    }
  }

  return changedCells
}

function boardsEqual(leftBoard, rightBoard) {
  return leftBoard.every((row, rowIndex) =>
    row.every((value, columnIndex) => value === rightBoard[rowIndex][columnIndex])
  )
}

function cloneBoard(board) {
  return board.map((row) => [ ...row ])
}

function cellKey(row, column) {
  return `${row}:${column}`
}
