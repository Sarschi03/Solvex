import { useState } from 'react'
import type { ManagerEmployee } from '../hooks/useManagerData'

import portrait1 from '../assets/portrait-1.jpg'
import portrait2 from '../assets/portrait-2.jpg'
import portrait3 from '../assets/portrait-3.jpg'
import portrait4 from '../assets/portrait-4.jpg'
import portrait5 from '../assets/portrait-5.jpg'
import portrait6 from '../assets/portrait-6.jpg'

const portraits = [portrait1, portrait2, portrait3, portrait4, portrait5, portrait6]

export function TechnicianPortrait({ employee, index }: { employee: ManagerEmployee; index: number }) {
  const [failedPhoto, setFailedPhoto] = useState<string | null>(null)
  const { first_name, last_name, profile_image_data: photo } = employee
  const name = first_name + ' ' + last_name
  const hasPhoto = photo && photo !== failedPhoto
  return <img
    className="technician-portrait"
    src={hasPhoto ? photo : portraits[index % portraits.length]}
    alt={hasPhoto ? name : 'Vzorčna fotografija: ' + name}
    title={hasPhoto ? undefined : 'Vzorčna fotografija'}
    onError={hasPhoto ? () => setFailedPhoto(photo) : undefined}
  />
}
