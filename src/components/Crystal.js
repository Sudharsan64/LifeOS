import React, { useEffect, useState } from 'react';
import Svg, { Polygon } from 'react-native-svg';
import { useIsFocused } from '@react-navigation/native';
import useMotion from '../hooks/useMotion';

// A triangulated antiprism with two peaks. Rotate in model space before
// perspective projection and draw the far faces first.
const ring = (y, phase) =>
  Array.from({ length: 6 }, (_, i) => {
    const a = ((i + phase) * Math.PI) / 3;
    return [Math.cos(a), y, Math.sin(a)];
  });
const vertices = [[0, -1.38, 0], ...ring(-0.46, 0), ...ring(0.46, 0.5), [0, 1.38, 0]];
const faces = Array.from({ length: 6 }, (_, i) => {
  const a = i + 1,
    b = ((i + 1) % 6) + 1;
  return [
    [0, a, b],
    [a, a + 6, b],
    [b, a + 6, b + 6],
    [13, b + 6, a + 6],
  ];
}).flat();
const palette = ['#D9E6FF', '#ABA3FF', '#7064EB', '#5046BD', '#68E7CE', '#8FC6FF'];
export default function Crystal({ turn }) {
  const motion = useMotion();
  const focused = useIsFocused();
  const [angle, setAngle] = useState(0.4);
  useEffect(() => {
    if (!motion || !focused) return;
    const start = Date.now();
    const timer = setInterval(() => {
      const t = Math.min(1, (Date.now() - start) / 1800);
      setAngle(0.4 + turn * 1.7 + Math.PI * 2 * (1 - (1 - t) ** 3));
      if (t >= 1) clearInterval(timer);
    }, 32);
    return () => clearInterval(timer);
  }, [turn, motion, focused]);
  const projected = vertices.map(([x, y, z]) => {
    const u = x * Math.cos(angle) - z * Math.sin(angle);
    const v = x * Math.sin(angle) + z * Math.cos(angle);
    const depth = v * Math.cos(0.32) + y * Math.sin(0.32);
    const h = y * Math.cos(0.32) - v * Math.sin(0.32);
    const scale = 145 / (5 - depth);
    return {
      point: [50 + (u * 0.94 + h * 0.34) * scale, 50 + (h * 0.94 - u * 0.34) * scale].join(','),
      depth,
    };
  });
  return (
    <Svg width={94} height={94} viewBox="0 0 100 100" accessible={false}>
      {faces
        .map((face, i) => ({
          i,
          depth: face.reduce((s, k) => s + projected[k].depth, 0),
          points: face.map((k) => projected[k].point).join(' '),
        }))
        .sort((a, b) => a.depth - b.depth)
        .map(({ i, points }) => (
          <Polygon
            key={i}
            points={points}
            fill={palette[(i + Math.floor(i / 4)) % 6]}
            stroke="#D3D9FF"
            strokeWidth={0.4}
          />
        ))}
    </Svg>
  );
}
