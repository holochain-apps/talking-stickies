import { snippetAround } from '@theweave/api';
import type { SearchMatch } from '@theweave/api';
import type { BoardState, Uuid } from './board';

// Search over boards, shared by the in-app search field and Moss's search.

export type StickyMatch = SearchMatch & { sticky: Uuid, text: string }

export type BoardSearchResult<H> = {
    hash: H,
    state: BoardState,
    inTitle: boolean,
    inDescription: boolean,
    matches: Array<SearchMatch>,
    stickies: Array<StickyMatch>,
    matchCount: number,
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
    const description = state.props?.description ?? ''
    const descSnippet = snippetAround(description, searchText)
    if (descSnippet) {
        matchCount++
        if (matches.length < max) matches.push({ snippet: descSnippet, label: 'Description' })
    }
    for (const sticky of state.stickies ?? []) {
        const text = sticky.props?.text ?? ''
        const snippet = snippetAround(text, searchText)
        if (!snippet) continue
        matchCount++
        const group = stickyGroupName(state, sticky.id)
        const match: StickyMatch = { snippet, label: group || 'Sticky', sticky: sticky.id, text }
        stickies.push(match)
        if (matches.length < max) matches.push({ snippet: match.snippet, label: match.label })
    }
    return { inDescription: !!descSnippet, matches, stickies, matchCount }
}

// Boards whose name, description or sticky text contains `searchFilter`,
// ignoring case. Name matches come first. `matches` holds at most
// `maxMatchesPerHit` entries; `stickies` holds every sticky that matched.
export function searchBoards<H>(boards: Iterable<[H, BoardState]>, searchFilter: string, maxMatchesPerHit: number): Array<BoardSearchResult<H>> {
    const searchText = searchFilter.trim().toLowerCase()
    if (!searchText) return []
    const inTitle: Array<BoardSearchResult<H>> = []
    const inContent: Array<BoardSearchResult<H>> = []
    for (const [hash, state] of boards) {
        if (!state) continue
        const titleMatch = (state.name ?? '').toLowerCase().includes(searchText)
        const { inDescription, matches, stickies, matchCount } = boardMatches(state, searchText, maxMatchesPerHit)
        if (!titleMatch && matchCount == 0) continue
        const result = { hash, state, inTitle: titleMatch, inDescription, matches, stickies, matchCount };
        (titleMatch ? inTitle : inContent).push(result)
    }
    return [...inTitle, ...inContent]
}
