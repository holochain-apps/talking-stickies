import { describe, expect, it } from 'vitest'
import { addLink, removeLink, restoreLink } from '../src/links'

describe('links', () => {
  it('adds a new link at the end', () => {
    expect(addLink(['a'], 'b')).toEqual(['a', 'b'])
  })

  it('returns the same list for a link it already holds', () => {
    const links = ['a', 'b']
    expect(addLink(links, 'a')).toBe(links)
  })

  it('removes by index without changing the original', () => {
    const links = ['a', 'b', 'c']
    expect(removeLink(links, 1)).toEqual(['a', 'c'])
    expect(links).toEqual(['a', 'b', 'c'])
  })

  it('restores a link where it was', () => {
    expect(restoreLink(['a', 'c'], 'b', 1)).toEqual(['a', 'b', 'c'])
  })

  it('restores at the end when the list got shorter, and only once', () => {
    expect(restoreLink(['a'], 'c', 2)).toEqual(['a', 'c'])
    const links = ['a', 'b']
    expect(restoreLink(links, 'b', 1)).toBe(links)
  })
})
