import type { WALUrl } from './util'

// Changes to a list of links. Each returns a new list and leaves the old one as it is.

/** Adds `url` at the end. Returns `links` itself if it already holds `url`. */
export function addLink(links: Array<WALUrl>, url: WALUrl): Array<WALUrl> {
    return links.includes(url) ? links : [...links, url]
}

export function removeLink(links: Array<WALUrl>, index: number): Array<WALUrl> {
    return links.filter((_, i) => i !== index)
}

/** Puts a removed link back where it was, or at the end if the list got shorter. Does nothing if it is back already. */
export function restoreLink(links: Array<WALUrl>, url: WALUrl, index: number): Array<WALUrl> {
    if (links.includes(url)) return links
    const next = [...links]
    next.splice(Math.min(index, next.length), 0, url)
    return next
}
