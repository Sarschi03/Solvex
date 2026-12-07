import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { OwnerHouseModel } from './OwnerHouseModel'

vi.mock('@google/model-viewer', () => ({}))
afterEach(cleanup)

it('loads the real GLB without a poster image and clears its loading message', () => {
  const { container } = render(<OwnerHouseModel />)
  const model = container.querySelector('model-viewer')!
  expect(new URL(model.getAttribute('src')!, 'http://localhost').pathname).toBe('/models/solar-house.glb')
  expect(model.hasAttribute('camera-controls')).toBe(true)
  expect(model.hasAttribute('poster')).toBe(false)
  expect(container.querySelector('img')).toBeNull()
  expect(screen.getByRole('status')).toBeTruthy()
  fireEvent(model, new Event('load'))
  expect(screen.queryByRole('status')).toBeNull()
})

it('explains unavailable WebGL/model rendering without silently substituting an image', () => {
  const { container } = render(<OwnerHouseModel />)
  fireEvent(container.querySelector('model-viewer')!, new Event('error'))
  expect(screen.getByRole('alert').textContent).toContain('WebGL')
  expect(screen.queryByRole('status')).toBeNull()
  expect(container.querySelector('img')).toBeNull()
})
