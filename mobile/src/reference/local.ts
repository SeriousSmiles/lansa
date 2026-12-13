import { gunzipSync, strFromU8 } from 'fflate';
import { toByteArray } from 'base64-js';
import packed from './document.json';
export interface LocalState {
  path: string;
  demo: boolean;
  user: {
    id: string;
    email: string;
    email_confirmed_at?: string;
    user_metadata?: Record<string, unknown>;
  } | null;
  role?: string;
  complete?: boolean;
}
export type Handler = (action: string, args: Record<string, any>) => Promise<unknown>;
export type Props = { state: LocalState; handle: Handler };
let template: string;
export const scriptValue = (v: unknown) =>
  JSON.stringify(v)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
export function documentFor(state: LocalState) {
  template ??= strFromU8(gunzipSync(toByteArray(packed)));
  const setup =
    'for(const k of ["localStorage","sessionStorage"]){try{void window[k].length;}catch{var m=new Map();Object.defineProperty(window,k,{value:{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k),clear:()=>m.clear()}});}}';
  return template.replace(
    '<!--LANSA_CONTEXT-->',
    () => '<script>' + setup + 'window.__LANSA_STATE__=' + scriptValue(state) + ';</script>',
  );
}
export async function dispatch(raw: string, service: Handler, reply: (v: any) => void) {
  if (raw.length > 12_000_000) return;
  let call;
  try {
    call = JSON.parse(raw);
  } catch {
    return;
  }
  if (
    call?.channel !== 'lansa-local' ||
    !Number.isSafeInteger(call.id) ||
    typeof call.action !== 'string'
  )
    return;
  try {
    const value = await service(call.action, call.args || {});
    reply({ id: call.id, value: value ?? null });
  } catch (e) {
    reply({ id: call.id, error: e instanceof Error ? e.message : 'Please try again.' });
  }
}
