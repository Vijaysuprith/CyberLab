// Starter, tests and reference solution for built-in challenges, loaded on demand: each file is its own small
// chunk, so the Python for ~200 challenges never sits in the main bundle.
import { useEffect, useState } from 'react'

const LOADERS = import.meta.glob('../content/*/*.py', { query: '?raw', import: 'default' }) as Record<string, () => Promise<string>>
const cache = new Map<string, Promise<string | undefined>>()

export type CodeFile = 'starter' | 'tests' | 'solution'
export const hasCodeFile = (slug: string, f: CodeFile) => `../content/${slug}/${f}.py` in LOADERS

export function loadCodeFile(slug: string, f: CodeFile): Promise<string | undefined> {
  const key = `../content/${slug}/${f}.py`
  let p = cache.get(key)
  if (!p) {
    const load = LOADERS[key]
    p = load ? load().catch(() => { cache.delete(key); return undefined }) : Promise.resolve(undefined)
    cache.set(key, p)
  }
  return p
}

/** undefined while loading, '' when the challenge has no such file */
export function useCodeFiles(slug: string, files: CodeFile[]): Record<CodeFile, string> | undefined {
  const key = files.join(',')
  const [got, setGot] = useState<{ slug: string; key: string; v: Record<CodeFile, string> } | null>(null)
  useEffect(() => {
    let live = true
    Promise.all(files.map((f) => loadCodeFile(slug, f))).then((vals) => {
      if (!live) return
      const v = { starter: '', tests: '', solution: '' } as Record<CodeFile, string>
      files.forEach((f, i) => { v[f] = vals[i] ?? '' })
      setGot({ slug, key, v })
    })
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, key])
  return got && got.slug === slug && got.key === key ? got.v : undefined
}
