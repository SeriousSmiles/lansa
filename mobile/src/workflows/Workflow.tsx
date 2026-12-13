import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { Modal, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, C, Round, s } from '../ui';
import { Surface } from './Surface';
import { workflowURL, type WorkflowRequest } from './origin';

const Open = createContext<(request: WorkflowRequest) => void>(() => {});
export const useWorkflow = () => useContext(Open);

export function WorkflowProvider({ children }: { children: React.ReactNode }) {
  const [request, setRequest] = useState<WorkflowRequest | null>(null);
  const insets = useSafeAreaInsets();
  const finish = useRef<null | (() => Promise<void>)>(null);
  const close = useCallback(() => {
    setRequest(null);
    finish.current = null;
    request?.onReturn?.();
  }, [request]);
  const dismiss = () => {
    if (finish.current) void finish.current();
    else close();
  };
  return (
    <Open.Provider value={setRequest}>
      {children}
      <Modal
        visible={!!request}
        animationType="slide"
        onRequestClose={dismiss}
        presentationStyle="fullScreen"
      >
        {request && (
          <View
            style={{
              flex: 1,
              paddingTop: insets.top,
              paddingBottom: insets.bottom,
              backgroundColor: C.white,
            }}
          >
            <View style={[s.header, { borderBottomWidth: 1, borderColor: C.line }]}>
              <Text accessibilityRole="header" style={[s.headerTitle, { flex: 1 }]}>
                {request.title}
              </Text>
              <Round name="close" label="Return to LANSA" onPress={dismiss} />
            </View>
            {request.demo ? (
              <View style={[s.content, { paddingVertical: 34 }]}>
                <Text style={s.title}>{request.title}</Text>
                <Text style={s.body}>
                  This tool uses your LANSA account. Sign in from the app’s welcome screen to open
                  your own work here.
                </Text>
                <Button label="Return to rehearsal" tone="light" onPress={close} />
              </View>
            ) : (
              <Surface
                url={workflowURL(request.path)}
                postJob={request.postJob}
                finish={finish}
                close={close}
              />
            )}
          </View>
        )}
      </Modal>
    </Open.Provider>
  );
}
