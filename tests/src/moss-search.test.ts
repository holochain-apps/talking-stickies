import { afterEach, assert, test } from 'vitest';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runScenario } from '@holochain-open-dev/tryorama';
import type { EntryHash } from '@holochain/client';
import { SynClient, SynStore } from '@holochain-syn/core';

import { type Board, type BoardDelta, Group, type Sticky, UngroupedId } from '../../ui/src/board';
import { BoardList } from '../../ui/src/boardList';
import { setMainBoardList } from '../../ui/src/boardSource';
import { appletServices } from '../../ui/src/we';
import { expectSearchContract } from './weave-test-kit/expect-search-contract';

const happ = resolve(dirname(fileURLToPath(import.meta.url)), '../../workdir/talking-stickies.happ');
const ROLE = 'talking-stickies';

let made = 0;
/**
 * A sticky as TalkingStickiesPane makes it, but with an id that holds no time. The search
 * falls back on the time in a sticky's id, which would hide a loader that reads no time.
 */
const sticky = (text: string): Sticky => ({
  id: `sticky-${++made}`,
  props: { text, color: '#D4F3EE', votes: {}, attachments: [] },
});
const add = (value: Sticky, group = UngroupedId): BoardDelta => ({ type: 'add-sticky', value, group });
const group = (name: string): Group => ({ id: `group-${++made}`, name });

afterEach(() => setMainBoardList(undefined));

// Runs the tool's own Moss search (ui/src/we.ts and its loaders in boardSource.ts) over boards
// that a real conductor returns. The unit tests in ui/ give the search hand-built boards, so
// they cannot see a loader that reads a wrong field or a time in the wrong unit.
test('Moss search over real boards follows the search contract', async () => {
  await runScenario(async (scenario) => {
    const startedAt = Date.now();
    const alice = await scenario.addPlayerWithApp({ appBundleSource: { type: 'path', value: happ } });
    const dnaHash = alice.cells[0].cell_id[0];
    const boardListOn = () => new BoardList(undefined as any, new SynStore(new SynClient(alice.appWs, ROLE, 'syn'), true));

    // Boards are made and changed as NewBoardDialog, EditBoardDialog and TalkingStickiesPane do.
    const writer = boardListOn();
    const make = (name: string, description = '', groups: Group[] = []) =>
      writer.makeBoard({ name, groups, voteTypes: [], props: { bgUrl: '', description, attachments: [] }, status: '' });
    const change = async (board: Board, deltas: BoardDelta[]) => {
      board.requestChanges(deltas);
      await board.session!.commitChanges();
    };
    // Board.leave() does not wait for the session's last calls, which then outlive the conductor.
    const leave = async (board: Board) => {
      await board.session!.leaveSession();
      board.session = undefined;
    };

    const renamed = await make('Horses');
    // Nobody changes this board after it is made.
    const untouched = await make('Zebra plan');
    // The query word is in the description, a group name, a loose sticky and a sticky in a group.
    const water = group('Water');
    const full = await make('Savanna', 'Where the zebra live', [group('Zebra crossing'), water]);
    const edited = sticky('a horse');
    const removed = sticky('a zebra that left');
    await change(full, [add(edited), add(sticky('ZEBRA drinks'), water.id), add(removed), add(sticky('a lion'))]);
    await change(full, [
      { type: 'update-sticky-props', id: edited.id, props: { ...edited.props, text: 'a striped zebra' } },
      { type: 'delete-sticky', id: removed.id },
    ]);
    // The in-app search shows archived boards, and so does this one.
    const archived = await make('Zebra archive');
    await writer.setActiveBoard(archived.hash);
    await writer.archiveBoard(archived.hash);

    const plain = await make('Plain');
    const gone = sticky('zebra');
    await change(plain, [add(sticky('a giraffe')), add(gone)]);
    await change(plain, [{ type: 'delete-sticky', id: gone.id }]);
    const lost = await make('Zebra lost');
    await change(lost, [{ type: 'set-name', name: 'Giraffe' }]);
    // The oldest board gets the word in its name last, so it is the most recent hit.
    await change(renamed, [{ type: 'set-name', name: 'Zebra renamed' }]);

    const boards = [renamed, untouched, full, archived, plain, lost];
    const hashes = boards.map((b) => b.hash);
    for (const board of boards) await leave(board);

    const check = async () => {
      const hits = await expectSearchContract({
        services: appletServices,
        client: alice.appWs,
        query: 'zebra',
        dnaHash,
        startedAt,
        expected: [
          { hash: hashes[0], name: 'Zebra renamed' },
          { hash: hashes[1], name: 'Zebra plan' },
          { hash: hashes[2], name: 'Savanna', matches: ['zebra'] },
          { hash: hashes[3], name: 'Zebra archive' },
        ],
        absent: [hashes[4], hashes[5]],
        order: [hashes[0], hashes[3], hashes[2], hashes[1]],
        recordInfoFor: () => ({ roleName: ROLE, integrityZomeName: 'syn_integrity', entryType: 'document' }),
      });
      // A sticky in a group carries the group's name as its label.
      assert.deepEqual(hits[2].matches.map((m: any) => m.label), ['Description', 'Group', 'Sticky', 'Water']);
      assert.equal(hits[0].matches, undefined, 'a name-only hit has no matches');
    };

    // A window without the main view: the search loads the boards itself.
    await check();

    // The main view is open: the search reads its board list.
    const main = boardListOn();
    setMainBoardList(main, ROLE);
    await check();

    // An open board is searched with the changes that are not committed yet.
    const open = await main.setActiveBoard(hashes[4] as EntryHash);
    open!.requestChanges([add(sticky('zebra foal'))]);
    const hits = await appletServices.searchAssets!(alice.appWs, dnaHash, undefined as any, 'foal', { limit: 10, maxMatchesPerHit: 5 });
    assert.deepEqual(hits.map((h) => h.assetInfo.name), ['Plain']);
    await leave(open!);
  });
});
