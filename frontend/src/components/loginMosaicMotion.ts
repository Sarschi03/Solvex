type MosaicCell = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15
type MosaicCheckpoint = readonly [MosaicCell, MosaicCell, MosaicCell]

export const mosaicCheckpoints = [
  [9, 10, 11],
  [2, 4, 14],
  [15, 8, 1],
  [5, 13, 3],
  [12, 0, 7],
  [6, 12, 13],
] as const satisfies readonly MosaicCheckpoint[]

const columns = [0.45, 1, 1, 0.45]
const rows = [0.55, 1, 1, 0.45]
const columnOffsets = [0, 0.45, 1.45, 2.45]
const rowOffsets = [0, 0.55, 1.55, 2.55]

export const mosaicCells = Array.from({ length: 16 }, (_, index) => {
  const column = index % 4
  const row = Math.floor(index / 4)
  return {
    x: `calc(${columnOffsets[column]} * var(--column-unit) + ${column} * var(--mosaic-gap))`,
    y: `calc(${rowOffsets[row]} * var(--row-unit) + ${row} * var(--mosaic-gap))`,
    width: `calc(${columns[column]} * var(--column-unit))`,
    height: `calc(${rows[row]} * var(--row-unit))`,
  }
})
