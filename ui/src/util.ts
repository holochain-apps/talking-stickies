import type { AppClient, DnaHash, EntryHash, ProvisionedCell } from "@holochain/client";

export function onVisible(element, callback) {
    new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
        if(entry.intersectionRatio > 0) {
            callback(element);
        }
        });
    }).observe(element);
}

// @ts-ignore because this is magic maid available in the vite.config.ts and I don't
// know how to get around the error messages
export const APP_VERSION = __APP_VERSION__
// @ts-ignore
export const DNA_VERSION = __DNA_VERSION__
export type WALUrl = string

export const hashEqual = (a:EntryHash, b:EntryHash) : boolean => {
  if (!a || !b) {
    return !a && !b
  }
  for (let i = a.length; -1 < i; i -= 1) {
    if ((a[i] !== b[i])) return false;
  }
  return true;
}

export const getMyDna = async (role:string, client: AppClient) : Promise<DnaHash>  => {
  const appInfo = await client.appInfo();
  const cellInfo = appInfo.cell_info[role][0].value as ProvisionedCell
  const dnaHash = cellInfo.cell_id[0]
  return dnaHash
} 

/** A Svelte action that sets properties on an element. Svelte 3 lowercases the names of
 *  attributes it sets on custom elements, so camel-case properties such as `weaveClient`
 *  must be set this way. */
export function setProps(node: HTMLElement, props: Record<string, unknown>) {
  Object.assign(node, props)
  return { update(next: Record<string, unknown>) { Object.assign(node, next) } }
}
