import { BrandLoader } from '../BrandLoader';
import React, { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import WebView from 'react-native-webview';
import type { Session } from '@supabase/supabase-js';
import { client, handoffRefresh } from '../client';
import { Button, Notice, s } from '../ui';
import { firstParty, sessionKey, site } from './origin';

const bootstrap = site + '/robots.txt';
const js = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c');
const guarded = (body: string) =>
  '(function(){if(window.top===window && location.origin===' +
  js(site) +
  '){' +
  body +
  '}})();true;';
const read = (closing: boolean) =>
  guarded(`
  var entry = JSON.parse(localStorage.getItem(${js(sessionKey)}) || 'null');
  window.ReactNativeWebView.postMessage(JSON.stringify({event:'session',closing:${closing},
    access:entry && entry.access_token,refresh:entry && entry.refresh_token}));
`);

type Props = {
  url: string;
  postJob?: boolean;
  finish: React.RefObject<null | (() => Promise<void>)>;
  close: () => void;
};

export function Surface({ url, finish, close, postJob }: Props) {
  const browser = useRef<WebView<{}>>(null);
  const [ready, setReady] = useState(false),
    [error, setError] = useState(''),
    [attempt, retry] = useState(0);
  const initial = useRef<Session | null>(null),
    entered = useRef(false),
    last = useRef('');
  const expected = useRef<string | null>(null),
    active = useRef(true),
    serial = useRef(Promise.resolve());
  const closing = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    active.current = true;
    entered.current = false;
    setReady(false);
    setError('');
    let current = true;
    void (async () => {
      await handoffRefresh(true);
      const { data, error } = await client().auth.getSession();
      if (!current) return;
      if (error) throw error;
      initial.current = data.session;
      expected.current = data.session?.user.id || null;
      last.current = data.session?.access_token || '';
      setReady(true);
    })().catch(() => {
      if (current)
        setError('LANSA could not open this session. Check your connection and try again.');
    });
    return () => {
      current = false;
      active.current = false;
      clearTimeout(closing.current);
      void handoffRefresh(false);
    };
  }, [attempt]);
  const done = () => {
    clearTimeout(closing.current);
    if (active.current) close();
  };
  useEffect(() => {
    finish.current = async () => {
      if (!entered.current || error) {
        done();
        return;
      }
      if (closing.current) return;
      browser.current?.injectJavaScript(read(true));
      closing.current = setTimeout(done, 2200);
    };
    return () => {
      finish.current = null;
    };
  });
  function load(address: string) {
    if (!firstParty(address)) return;
    if (address === bootstrap && !entered.current) {
      const seed = initial.current;
      // Start the real LANSA page only after its storage has the current account.
      // No credentials appear in navigation, logs, or third-party documents.
      const storage = seed
        ? 'localStorage.setItem(' + js(sessionKey) + ',' + js(JSON.stringify(seed)) + ');'
        : 'localStorage.removeItem(' + js(sessionKey) + ');';
      browser.current?.injectJavaScript(guarded(storage + 'location.replace(' + js(url) + ');'));
      return;
    }
    if (address === bootstrap) return;
    entered.current = true;
    if (postJob)
      browser.current?.injectJavaScript(
        guarded(`
      if(!window.__lansaCreateIntent && location.pathname==='/employer-dashboard'){
        window.__lansaCreateIntent=true;
        function enterWizard(){
          var b=document.querySelector('button[aria-label="Post a job"]');
          if(!b || b.disabled) return false;
          b.click();return true;
        }
        if(!enterWizard()){
          var observer=new MutationObserver(function(){if(enterWizard())observer.disconnect();});
          observer.observe(document.body,{childList:true,subtree:true});setTimeout(function(){observer.disconnect();},15000);
        }
      }`),
      );

    browser.current?.injectJavaScript(
      guarded(`
      if(!window.__lansaSessionWatch){
        var lastSent;
        function sync(){
          var e=JSON.parse(localStorage.getItem(${js(sessionKey)}) || 'null');
          var t=e && e.access_token;
          if(t===lastSent) return;
          lastSent=t;
          window.ReactNativeWebView.postMessage(JSON.stringify({event:'session',access:t,refresh:e && e.refresh_token}));
        }
        window.__lansaSessionWatch=setInterval(sync,1250);
        window.addEventListener('pagehide',sync); sync();
      }`),
    );
  }
  function message(address: string, raw: string) {
    if (!entered.current || !firstParty(address) || raw.length > 12000) return;
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    if (msg?.event !== 'session') return;
    const { access, refresh, closing: shouldClose } = msg;
    serial.current = serial.current
      .then(async () => {
        if (!active.current) return;
        if (
          access &&
          refresh &&
          access !== last.current &&
          typeof access === 'string' &&
          typeof refresh === 'string'
        ) {
          const auth = client().auth;
          const result = await auth.getUser(access);
          if (
            result.error ||
            !result.data.user ||
            (expected.current && expected.current !== result.data.user.id)
          )
            return;
          if (!active.current) return;
          const saved = await auth.setSession({ access_token: access, refresh_token: refresh });
          if (saved.error) throw saved.error;
          expected.current = result.data.user.id;
          last.current = access;
        } else if (!access && last.current) {
          await client().auth.signOut({ scope: 'local' });
          last.current = '';
          expected.current = null;
        }
        if (shouldClose) done();
      })
      .catch(() => {
        if (active.current) setError('Your session could not sync. Reopen this tool to reconnect.');
      });
  }
  if (error)
    return (
      <View style={s.content}>
        <Notice error text={error} />
        <Button label="Try again" onPress={() => retry((a) => a + 1)} />
        <Button label="Return to LANSA" tone="light" onPress={done} />
      </View>
    );
  if (!ready)
    return (
      <View style={s.content}>
        <BrandLoader />
        <Text style={s.caption}>Opening LANSA…</Text>
      </View>
    );
  return (
    <WebView<{}>
      key={attempt}
      ref={browser}
      source={{ uri: bootstrap }}
      incognito
      javaScriptEnabled
      domStorageEnabled
      sharedCookiesEnabled={false}
      thirdPartyCookiesEnabled={false}
      setSupportMultipleWindows
      onOpenWindow={(e) => {
        if (firstParty(e.nativeEvent.targetUrl))
          browser.current?.injectJavaScript(
            guarded('location.assign(' + js(e.nativeEvent.targetUrl) + ');'),
          );
      }}
      mixedContentMode="never"
      allowFileAccess={false}
      allowFileAccessFromFileURLs={false}
      allowUniversalAccessFromFileURLs={false}
      originWhitelist={['*']}
      onShouldStartLoadWithRequest={(r) => firstParty(r.url)}
      onLoadEnd={(e) => load(e.nativeEvent.url)}
      onMessage={(e) => message(e.nativeEvent.url, e.nativeEvent.data)}
      startInLoadingState
      renderLoading={() => <BrandLoader />}
      onError={() => setError('LANSA could not load this page. Check your internet connection.')}
      onHttpError={(e) => {
        if (e.nativeEvent.url === bootstrap && e.nativeEvent.statusCode >= 400)
          setError('LANSA is unavailable. Try again shortly.');
      }}
    />
  );
}
