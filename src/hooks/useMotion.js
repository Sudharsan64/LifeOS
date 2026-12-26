import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useSelector } from 'react-redux';

export default function useMotion() {
  const reduced = useSelector((s) => s.auth.preferences?.reduceMotion);
  const [system, setSystem] = useState(true);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => {
        if (active) setSystem(v);
      })
      .catch(() => {});
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', setSystem);
    return () => {
      active = false;
      listener.remove();
    };
  }, []);
  return !(system || reduced);
}
