import React, { useEffect, useMemo, useRef } from 'react';
import { documentFor, dispatch, type Props } from './local';
export function Reference({ state, handle }: Props) {
  const frame = useRef<HTMLIFrameElement>(null),
    handler = useRef(handle);
  handler.current = handle;
  const html = useMemo(
    () => documentFor(state),
    [state.path, state.user?.id, state.demo, state.complete, state.role],
  );
  useEffect(() => {
    function listen(e: MessageEvent) {
      if (e.source !== frame.current?.contentWindow || typeof e.data !== 'string') return;
      void dispatch(e.data, handler.current, (v) =>
        frame.current?.contentWindow?.postMessage({ lansaReply: v }, '*'),
      );
    }
    window.addEventListener('message', listen);
    return () => window.removeEventListener('message', listen);
  }, []);
  return React.createElement('iframe', {
    ref: frame,
    title: 'LANSA ' + (state.path === '/login' ? 'sign in' : 'event'),
    sandbox: 'allow-scripts allow-forms allow-downloads',
    srcDoc: html,
    style: { flex: 1, width: '100%', minHeight: 0, border: 0, background: '#fff' },
  });
}
