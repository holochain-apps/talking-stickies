import { describe, expect, it } from 'vitest'
import { searchBoards, stickyGroupName } from '../src/boardSearch'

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
