from pathlib import Path
p=Path('src/Gate.tsx')
s=p.read_text().replace("import { useState }", "import { useEffect, useState }")
s="import * as SecureStore from 'expo-secure-store';\n"+s
s=s.replace("  const useSession = async () => {","""  const [authCheck, setAuthCheck] = useState('QA session starting');
  useEffect(() => {
    if (page !== 'login') return;
    let active = true;
    const report = (value: string) => { if (active) setAuthCheck(value); };
    void Promise.resolve().then(async () => {
      const auth = client().auth;
      report('QA session initialized');
      const { error } = await auth.getSession();
      if (error) throw error;
      await SecureStore.setItemAsync('lansa-simulator-qa-session', 'verified');
      const saved = await SecureStore.getItemAsync('lansa-simulator-qa-session');
      await SecureStore.deleteItemAsync('lansa-simulator-qa-session');
      report(saved === 'verified' ? 'QA session ready' : 'QA secure write failed');
    }).catch((err) => report('QA session error ' + (err?.message || String(err))));
    return () => { active = false; };
  }, [page]);
  const useSession = async () => {""")
s=s.replace('        <Pressable accessibilityRole="button" onPress={() => show(\'intro\')}','        <Text style={{position:"absolute",right:2,top:0,fontSize:8}}>{authCheck}</Text>\n        <Pressable accessibilityRole="button" onPress={() => show(\'intro\')}')
assert 'QA session ready' in s and '{authCheck}</Text>' in s
p.write_text(s)
