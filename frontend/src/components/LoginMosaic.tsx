import type { CSSProperties } from 'react'
import solarPhoto from '../assets/solar-technician.jpg'
import { mosaicCells, mosaicCheckpoints } from './loginMosaicMotion'

const cardColors = ['green', 'black', 'white'] as const

export function LoginMosaic({ animate = false }: { animate?: boolean }) {
  return (
    <section className={`login-mosaic${animate ? ' login-mosaic-animated' : ''}`} aria-label="Serviserka ob sončnih panelih"
      style={{ '--solar-photo': `url("${solarPhoto}")` } as CSSProperties}>
      {mosaicCells.map((cell, index) => (
        <div key={index} className={`mosaic-photo${[0, 7, 14].includes(index) ? ' mosaic-photo-blurred' : ''}`} aria-hidden="true"
          style={{ '--tile-x': cell.x, '--tile-y': cell.y } as CSSProperties} />
      ))}
      {cardColors.map((color, cardIndex) => (
        <div key={color} className={`mosaic-card mosaic-card-${color}`} aria-hidden="true"
          style={Object.fromEntries(mosaicCheckpoints.flatMap((checkpoint, step) => (
            Object.entries(mosaicCells[checkpoint[cardIndex]]).map(([property, value]) => [`--step-${step}-${property}`, value])
          ))) as CSSProperties} />
      ))}
    </section>
  )
}
