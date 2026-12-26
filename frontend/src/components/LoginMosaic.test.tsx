import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { LoginMosaic } from './LoginMosaic'
import { mosaicCheckpoints } from './loginMosaicMotion'

afterEach(cleanup)

describe('Fotografski mozaik', () => {
  it.each([false, true])('ohrani vseh 16 fotografij pod tremi barvami pri animate=%s', (animate) => {
    render(<LoginMosaic animate={animate} />)
    const mosaic = screen.getByRole('region', { name: 'Servisna ekipa ob sončnih panelih' })
    const photos = mosaic.querySelectorAll('.mosaic-photo')
    expect(photos).toHaveLength(16)
    expect(new Set(Array.from(photos, (photo) => photo.getAttribute('style'))).size).toBe(16)
    expect(mosaic.querySelectorAll('.mosaic-card')).toHaveLength(3)
    for (const color of ['green', 'black', 'white']) {
      expect(mosaic.querySelector(`.mosaic-card-${color}`)?.getAttribute('aria-hidden')).toBe('true')
    }
    expect(mosaic.classList.contains('login-mosaic-animated')).toBe(animate)
  })

  it('barve obiščejo vsako celico mreže brez prekrivanja na postajah', () => {
    expect([...new Set(mosaicCheckpoints.flat())].sort((a, b) => a - b)).toEqual(
      Array.from({ length: 16 }, (_, index) => index),
    )
    expect(new Set(mosaicCheckpoints.map((checkpoint) => checkpoint.join(','))).size).toBe(6)
    for (const checkpoint of mosaicCheckpoints) {
      expect(new Set(checkpoint).size).toBe(3)
    }
    for (const cardIndex of [0, 1, 2]) {
      const route = mosaicCheckpoints.map((checkpoint) => checkpoint[cardIndex])
      expect(new Set(route).size).toBe(6)
      expect(new Set(route.map((cell) => Math.floor(cell / 4))).size).toBe(4)
      expect(new Set(route.map((cell) => cell % 4)).size).toBeGreaterThan(1)
    }
  })
})
