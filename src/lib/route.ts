import { useEffect, useState } from 'react'

// Routes are plain #names: #problems, #tracks, #pulse, #progress, #c-<slug>
export function useRoute() {
  const read = () => location.hash.replace(/^#/, '') || 'home'
  const [r, setR] = useState(read)
  useEffect(() => {
    const on = () => { setR(read()); window.scrollTo(0, 0) }
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  return r
}
export const go = (r: string) => { location.hash = r }
