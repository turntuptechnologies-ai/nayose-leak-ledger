import { useEffect, useState } from 'react';

// 画面は「選ぶ」と「結果」の 2 つ。URL の # で切り替えるので、ブラウザの戻るで前の画面に戻れる。
export type Route = 'pick' | 'result';

export const RESULT_HASH = '#/result';
export const PICK_HASH = '#/';

export function routeOf(hash: string): Route {
  return hash === RESULT_HASH ? 'result' : 'pick';
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => routeOf(window.location.hash));
  useEffect(() => {
    const onChange = () => {
      setRoute(routeOf(window.location.hash));
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}
