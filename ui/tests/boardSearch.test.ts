import { describe, expect, it } from 'vitest'
import { v1 as uuidv1, v4 as uuidv4 } from 'uuid'
import { searchBoards, searchHits, stickyGroupName } from '../src/boardSearch'
import { boardLastModified, uuidTime } from '../src/boardTimes'

const sticky = (id: string, text: string) => ({ id, props: { text, color: '', votes: {}, attachments: [] } })

const board = (name: string, stickies: Array<any>, description = ''): any => ({
  status: '',
  name,
  groups: [{ id: 'g1', name: 'Ideas' }],
  grouping: { g1: ['s1'], _: stickies.map(s => s.id).filter(id => id != 's1') },
  stickies,
  voteTypes: [],
  props: { bgUrl: '', description, attachments: [] },
  boundTo: [],
})

describe('searchBoards', () => {
  const withApples = board('Groceries', [sticky('s1', 'Green apples'), sticky('s2', 'pears')])
  const titled = board('Apple retro', [])

  it('puts name matches first and labels sticky matches with their group', () => {
    const results = searchBoards([['a', withApples], ['b', titled]], 'APPLE', 5)
    expect(results.map(r => [r.hash, r.inTitle, r.matchCount])).toEqual([['b', true, 0], ['a', false, 1]])
    expect(results[1].matches[0]).toEqual({ label: 'Ideas', snippet: { before: 'Green ', match: 'apple', after: 's' } })
    expect(results[1].stickies.map(s => s.sticky)).toEqual(['s1'])
  })

  it('labels ungrouped stickies and description matches', () => {
    const b = board('x', [sticky('s2', 'pears')], 'about pears')
    const [r] = searchBoards([['a', b]], 'pear', 5)
    expect(r.inDescription).toBe(true)
    expect(r.matches.map(m => m.label)).toEqual(['Description', 'Sticky'])
  })

  it('returns nothing for an empty filter', () => {
    expect(searchBoards([['a', withApples]], '  ', 5)).toEqual([])
  })

  it('caps matches but counts and keeps every sticky', () => {
    const many = board('x', [sticky('a', 'q1'), sticky('b', 'q2'), sticky('c', 'q3')])
    const [r] = searchBoards([['a', many]], 'q', 2)
    expect(r.matches.length).toBe(2)
    expect(r.stickies.length).toBe(3)
    expect(r.matchCount).toBe(3)
  })
})

describe('stickyGroupName', () => {
  it('finds the group name, or "" when ungrouped', () => {
    const b = board('x', [sticky('s1', ''), sticky('s2', '')])
    expect(stickyGroupName(b, 's1')).toBe('Ideas')
    expect(stickyGroupName(b, 's2')).toBe('')
  })
})

describe('searchHits', () => {
  const dna = new Uint8Array([1]) as any
  const h = (n: number) => new Uint8Array([n]) as any
  const options = { limit: 10, maxMatchesPerHit: 5 }

  it('returns [] for an empty query', () => {
    expect(searchHits([[h(1), board('Plan', [])]], ' ', options, dna, 'icon')).toEqual([])
  })

  it('leaves out matches and matchCount when only the name matches', () => {
    const [hit] = searchHits([[h(1), board('Plan', []), 1000]], 'plan', options, dna, 'icon')
    expect(hit).toEqual({ wal: { hrl: [dna, h(1)], context: {} }, assetInfo: { icon_src: 'icon', name: 'Plan' }, lastModified: 1000 })
  })

  it('caps matches at maxMatchesPerHit and sets matchCount', () => {
    const b = board('x', [sticky('a', 'q1'), sticky('b', 'q2'), sticky('c', 'q3')], 'q desc')
    const [hit] = searchHits([[h(1), b]], 'q', { ...options, maxMatchesPerHit: 2 }, dna, 'icon')
    expect(hit.matches!.map(m => m.label)).toEqual(['Description', 'Sticky'])
    expect(hit.matchCount).toBe(4)
    const [all] = searchHits([[h(1), b]], 'q', options, dna, 'icon')
    expect(all.matches!.length).toBe(4)
    expect(all.matchCount).toBeUndefined()
  })

  it('matches group names', () => {
    const [hit] = searchHits([[h(1), board('x', [])]], 'idea', options, dna, 'icon')
    expect(hit.matches).toEqual([{ label: 'Group', snippet: { before: '', match: 'Idea', after: 's' } }])
  })

  it('sorts by lastModified, puts hits without a time last, then cuts to limit', () => {
    const boards: any = [
      [h(1), board('zz none', [])],
      [h(2), board('zz old', []), 1000],
      [h(3), board('x', [sticky('s2', 'zz')]), 3000],
      [h(4), board('zz mid', []), 2000],
    ]
    const hits = searchHits(boards, 'zz', options, dna, 'icon')
    expect(hits.map(x => [x.assetInfo.name, x.lastModified])).toEqual([['x', 3000], ['zz mid', 2000], ['zz old', 1000], ['zz none', undefined]])
    expect(hits[3]).not.toHaveProperty('lastModified')
    expect(searchHits(boards, 'zz', { ...options, limit: 2 }, dna, 'icon').map(x => x.assetInfo.name)).toEqual(['x', 'zz mid'])
  })

  it('takes the time from v1 uuids of stickies when there is no tip time', () => {
    const msecs = Date.UTC(2026, 11, 15)
    const [hit] = searchHits([[h(1), board('x', [sticky(uuidv1({ msecs }), 'zz')])]], 'zz', options, dna, 'icon')
    expect(hit.lastModified).toBe(msecs)
  })
})

describe('boardTimes', () => {
  it('reads the time of a v1 uuid and no time for other ids', () => {
    const msecs = Date.UTC(2026, 11, 14, 12, 30, 15, 123)
    expect(uuidTime(uuidv1({ msecs }))).toBe(msecs)
    expect(uuidTime(uuidv4())).toBeUndefined()
    expect(uuidTime('_')).toBeUndefined()
  })

  it('takes the latest of the tip time and the sticky and group uuids', () => {
    const b = board('x', [sticky(uuidv1({ msecs: 5000 }), '')])
    b.groups.push({ id: uuidv1({ msecs: 6000 }), name: 'g' })
    expect(boardLastModified(b)).toBe(6000)
    expect(boardLastModified(b, 9000)).toBe(9000)
    expect(boardLastModified(board('x', []))).toBeUndefined()
  })
})
