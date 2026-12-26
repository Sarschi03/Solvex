import { createElement, useEffect, useRef, useState } from 'react'

/** Local GLB rendered with WebGL; no poster image or automatic rotation. */
export function OwnerHouseModel() {
  const model = useRef<HTMLElement>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')

  useEffect(() => {
    const element = model.current
    let active = true
    const loaded = () => { if (active) setStatus('ready') }
    const failed = () => { if (active) setStatus('error') }
    element?.addEventListener('load', loaded)
    element?.addEventListener('error', failed)
    void import('@google/model-viewer').catch(failed)
    return () => {
      active = false
      element?.removeEventListener('load', loaded)
      element?.removeEventListener('error', failed)
    }
  }, [])

  return (
    <div className="customer-house-model">
      {createElement('model-viewer', {
        ref: model,
        src: '/models/solar-house.glb?v=3',
        alt: 'Tridimenzionalni model svetlo sive hiše s sončnimi paneli. Povleci za vrtenje.',
        'camera-controls': true,
        'disable-zoom': true,
        'disable-pan': true,
        'touch-action': 'pan-y',
        'camera-orbit': '-35deg 65deg 80%',
        'min-camera-orbit': 'auto 30deg auto',
        'max-camera-orbit': 'auto 85deg auto',
        'field-of-view': '30deg',
        'environment-image': 'legacy',
        'shadow-intensity': '0.85',
        'shadow-softness': '1',
        exposure: '0.75',
        'interaction-prompt': 'none',
        loading: 'eager',
      })}
      {status === 'loading' && <p className="house-model-status" role="status">Nalaganje 3D modela …</p>}
      {status === 'error' && <p className="house-model-status" role="alert">3D prikaz ni na voljo. Preveri, ali brskalnik podpira WebGL, in osveži stran.</p>}
    </div>
  )
}
