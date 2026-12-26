import React, { useEffect, useState } from 'react';
import CloudPhoto from './CloudPhoto';
import { Text, View } from 'react-native';
import { Button } from './common';
import { useTheme } from '../theme/ThemeProvider';
import useMotion from '../hooks/useMotion';

export default function Gallery({ photos, start }) {
  const { colors } = useTheme();
  const [index, setIndex] = useState(start);
  const [playing, setPlaying] = useState(false);
  const [missing, setMissing] = useState(null);
  const motion = useMotion();
  useEffect(() => {
    if (!motion || !playing) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % photos.length), 3000);
    return () => clearInterval(timer);
  }, [playing, motion, photos.length]);
  return (
    <View style={{ gap: 12 }}>
      {missing === index ? (
        <Text style={{ color: colors.textPrimary }}>
          This photo is unavailable. Add it again from your library.
        </Text>
      ) : (
        <CloudPhoto
          accessibilityLabel={'Memory photo ' + (index + 1)}
          id={photos[index].id}
          resizeMode="contain"
          onError={() => setMissing(index)}
          style={{ height: 300, width: '100%' }}
        />
      )}
      <Text
        accessibilityLiveRegion="polite"
        style={{ textAlign: 'center', color: colors.textSecondary }}
      >
        {index + 1} / {photos.length}
      </Text>
      {photos.length > 1 && (
        <>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Button
              style={{ flex: 1 }}
              title="Previous"
              variant="outline"
              onPress={() => setIndex((index + photos.length - 1) % photos.length)}
            />
            <Button
              style={{ flex: 1 }}
              title="Next"
              variant="outline"
              onPress={() => setIndex((index + 1) % photos.length)}
            />
          </View>
          {motion && (
            <Button title={playing ? 'Pause' : 'Play slideshow'} onPress={() => setPlaying(!playing)} />
          )}
        </>
      )}
    </View>
  );
}
