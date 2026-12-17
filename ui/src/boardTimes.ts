import type { BoardState } from './board';

/** 100-nanosecond steps between 1582-10-15, where v1 uuids start, and the Unix epoch. */
const UUID_EPOCH_OFFSET = 0x01b21dd213814000n;

const UUID_V1 = /^([0-9a-f]{8})-([0-9a-f]{4})-1([0-9a-f]{3})-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** When a v1 uuid was made, in milliseconds since the Unix epoch. Undefined for any other id. */
export function uuidTime(id: string): number | undefined {
  const parts = UUID_V1.exec(id ?? '');
  if (!parts) return undefined;
  const [, low, mid, high] = parts;
  return Number((BigInt(`0x${high}${mid}${low}`) - UUID_EPOCH_OFFSET) / 10000n);
}

/** The latest of `times`, leaving out the ones that are not usable times. */
export function latest(...times: Array<number | undefined>): number | undefined {
  let newest: number | undefined;
  for (const time of times) {
    if (Number.isFinite(time) && time! > 0 && (newest === undefined || time! > newest)) newest = time;
  }
  return newest;
}

/**
 * When a board last changed, in milliseconds since the Unix epoch.
 * `tipTime` is the time of the workspace's tip commit, the last saved change.
 * The board state itself holds no times, so without a tip the newest v1 uuid of
 * a sticky or group (when it was made) is the best guess.
 */
export function boardLastModified(state: BoardState, tipTime?: number): number | undefined {
  return latest(
    tipTime,
    ...(state.stickies ?? []).map((s) => uuidTime(s.id)),
    ...(state.groups ?? []).map((g) => uuidTime(g.id)),
  );
}
