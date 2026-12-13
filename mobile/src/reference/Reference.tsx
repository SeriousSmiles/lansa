import { useMemo, useRef } from 'react';
import WebView from 'react-native-webview';
import { View } from 'react-native';
import { BrandLoader } from '../BrandLoader';
import { documentFor, dispatch, scriptValue, type Props } from './local';

export function Reference({ state, handle }: Props) {
  const view = useRef<WebView<{}>>(null);
  const html = useMemo(
    () => documentFor(state),
    [state.path, state.user?.id, state.demo, state.complete, state.role],
  );
  return (
    <WebView<{}>
      ref={view}
      source={{ html }}
      originWhitelist={['*']}
      contentInsetAdjustmentBehavior="never"
      automaticallyAdjustContentInsets={false}
      startInLoadingState
      renderLoading={() => (
        <View
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#fff',
          }}
        >
          <BrandLoader />
        </View>
      )}
      javaScriptEnabled
      domStorageEnabled
      setSupportMultipleWindows
      onOpenWindow={() => {}}
      allowFileAccess={false}
      allowFileAccessFromFileURLs={false}
      allowUniversalAccessFromFileURLs={false}
      mixedContentMode="never"
      sharedCookiesEnabled={false}
      onShouldStartLoadWithRequest={(r) =>
        r.url === 'about:blank' || r.url === 'about:srcdoc' || r.url.startsWith('data:text/html,')
      }
      onMessage={(e) =>
        void dispatch(e.nativeEvent.data, handle, (v) =>
          view.current?.injectJavaScript('window.lansaReply(' + scriptValue(v) + ');true;'),
        )
      }
      style={{ flex: 1, backgroundColor: '#fff' }}
    />
  );
}
