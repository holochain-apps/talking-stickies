import { snippetAround } from '@theweave/api';
import type { SearchHit, SearchMatch, SearchOptions } from '@theweave/api';
import type { DnaHash, EntryHash } from '@holochain/client';
import type { BoardState, Uuid } from './board';
import { boardLastModified } from './boardTimes';

// Search over boards, shared by the in-app search field and Moss's search.

/** A board's hash, its latest state, and the time of its tip commit in milliseconds. */
export type SearchableBoard<H> = [hash: H, state: BoardState, tipTime?: number]

export type StickyMatch = SearchMatch & { sticky: Uuid, text: string }

export type BoardSearchResult<H> = {
    hash: H,
    state: BoardState,
    inTitle: boolean,
    inDescription: boolean,
    inGroup: boolean,
    matches: Array<SearchMatch>,
    stickies: Array<StickyMatch>,
    matchCount: number,
    lastModified: number | undefined,
}

// The name of the group a sticky is in, or "" if it is ungrouped.
export function stickyGroupName(board: BoardState, stickyId: Uuid): string {
    for (const [gId, stickies] of Object.entries(board.grouping ?? {})) {
        if (stickies.includes(stickyId)) {
            const g = (board.groups ?? []).find((g) => g.id == gId)
            if (g) return g.name
        }
    }
    return ""
}

function boardMatches(state: BoardState, searchText: string, max: number) {
    const matches: Array<SearchMatch> = []
    const stickies: Array<StickyMatch> = []
    let matchCount = 0
    const add = (match: SearchMatch) => {
        matchCount++
        if (matches.length < max) matches.push({ snippet: match.snippet, label: match.label })
    }
    const descSnippet = snippetAround(state.props?.description ?? '', searchText)
    if (descSnippet) add({ snippet: descSnippet, label: 'Description' })
    let inGroup = false
    for (const group of state.groups ?? []) {
        const snippet = snippetAround(group.name ?? '', searchText)
        if (!snippet) continue
        inGroup = true
        add({ snippet, label: 'Group' })
    }
    for (const sticky of state.stickies ?? []) {
        const text = sticky.props?.text ?? ''
        const snippet = snippetAround(text, searchText)
        if (!snippet) continue
        const group = stickyGroupName(state, sticky.id)
        const match: StickyMatch = { snippet, label: group || 'Sticky', sticky: sticky.id, text }
        stickies.push(match)
        add(match)
    }
    return { inDescription: !!descSnippet, inGroup, matches, stickies, matchCount }
}

// Boards whose name, description, group names or sticky text contain
// `searchFilter`, ignoring case. The most recently changed come first and
// boards without a time last; for equal times name matches come first.
// `matches` holds at most `maxMatchesPerHit` entries; `stickies` holds every
// sticky that matched.
export function searchBoards<H>(boards: Iterable<SearchableBoard<H>>, searchFilter: string, maxMatchesPerHit: number): Array<BoardSearchResult<H>> {
    const searchText = searchFilter.trim().toLowerCase()
    if (!searchText) return []
    const found: Array<{ result: BoardSearchResult<H>, order: number }> = []
    for (const [hash, state, tipTime] of boards) {
        if (!state) continue
        const inTitle = (state.name ?? '').toLowerCase().includes(searchText)
        const { inDescription, inGroup, matches, stickies, matchCount } = boardMatches(state, searchText, maxMatchesPerHit)
        if (!inTitle && matchCount == 0) continue
        const lastModified = boardLastModified(state, tipTime)
        found.push({
            result: { hash, state, inTitle, inDescription, inGroup, matches, stickies, matchCount, lastModified },
            order: found.length,
        })
    }
    return found
        .sort((a, b) =>
            (b.result.lastModified ?? 0) - (a.result.lastModified ?? 0)
            || Number(b.result.inTitle) - Number(a.result.inTitle)
            || a.order - b.order)
        .map((f) => f.result)
}

// The boards that match `searchFilter` as Moss search hits, one per board,
// cut to `options.limit` after sorting.
export function searchHits(boards: Iterable<SearchableBoard<EntryHash>>, searchFilter: string, options: SearchOptions, dnaHash: DnaHash, iconSrc: string): Array<SearchHit> {
    return searchBoards(boards, searchFilter, Math.max(0, options.maxMatchesPerHit))
        .slice(0, Math.max(0, options.limit))
        .map(({ hash, state, matches, matchCount, lastModified }) => {
            const hit: SearchHit = {
                wal: { hrl: [dnaHash, hash], context: {} },
                assetInfo: { icon_src: iconSrc, name: state.name },
            }
            if (matches.length > 0) hit.matches = matches
            if (matchCount > matches.length) hit.matchCount = matchCount
            if (lastModified !== undefined) hit.lastModified = lastModified
            return hit
        })
}
