import { useEffect, useState, type ComponentType } from 'react';
import { Text, View } from 'react-native';

let loading: Promise<ComponentType> | undefined;

function loadPop() {
  if (!loading) {
    loading = (async () => {
      const { LoadSkiaWeb } = await import('@shopify/react-native-skia/lib/module/web');
      const base = process.env.EXPO_BASE_URL ?? '/ultimate-satisfying-app';
      await LoadSkiaWeb({ locateFile: (file: string) => base.replace(/\/$/, '') + '/' + file });
      return (await import('./PopGameSkia')).default;
    })().catch((error) => { loading = undefined; throw error; });
  }
  return loading;
}

export default function PopGameWeb() {
  const [Component, setComponent] = useState<ComponentType | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    loadPop().then((Game) => {
      if (active) setComponent(() => Game);
    }).catch((error) => {
      console.error('Unable to load Pop graphics', error);
      if (active) setFailed(true);
    });
    return () => { active = false; };
  }, []);

  if (Component) return <Component />;
  return <View style={{ flex: 1, backgroundColor: '#090a0e', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#96919d' }}>{failed ? 'Unable to load texture' : 'Loading texture…'}</Text></View>;
}
