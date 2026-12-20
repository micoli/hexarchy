import { describe, expect, it } from 'vitest'

const sources = import.meta.glob('./*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

describe('sim purity', () => {
  it('uses no source of non-determinism or platform API', () => {
    const forbidden = /Math\.random|Date\.now|new Date|performance\.now|\bdocument\b|\bwindow\b|from 'three'|from 'react'/
    const offenders = Object.entries(sources)
      .filter(([file]) => !file.endsWith('.test.ts'))
      .filter(([, source]) => forbidden.test(source))
      .map(([file]) => file)
    expect(offenders).toEqual([])
  })
})
