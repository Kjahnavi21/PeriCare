/**
 * Large Flower Decoration Component - Maximalist large botanical elements
 * For prominent display in screens
 */
import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Path, Circle, Ellipse, G } from 'react-native-svg';
import { colors } from '../theme/colors';

interface LargeFlowerDecorationProps {
  type?: 'lily' | 'pansy' | 'lotus' | 'monstera';
  size?: number;
  position?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center';
  opacity?: number;
}

export const LargeFlowerDecoration: React.FC<LargeFlowerDecorationProps> = ({
  type = 'lily',
  size = 300,
  position = 'top-right',
  opacity = 0.2,
}) => {
  const positions = {
    'top-left': { x: -size * 0.3, y: -size * 0.3 },
    'top-right': { x: size * 0.7, y: -size * 0.3 },
    'bottom-left': { x: -size * 0.3, y: size * 0.7 },
    'bottom-right': { x: size * 0.7, y: size * 0.7 },
    'center': { x: size * 0.2, y: size * 0.2 },
  };

  const pos = positions[position];

  const renderLily = () => (
    <G transform={`translate(${pos.x}, ${pos.y}) scale(${size / 400})`}>
      {/* Outer petals */}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Ellipse
          key={`outer-${i}`}
          cx={200 + Math.cos(i * Math.PI / 3) * 120}
          cy={200 + Math.sin(i * Math.PI / 3) * 120}
          rx="60"
          ry="140"
          fill={colors.dustyRose}
          opacity={opacity}
          transform={`rotate(${i * 60}, 200, 200)`}
        />
      ))}
      {/* Inner petals */}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Ellipse
          key={`inner-${i}`}
          cx={200 + Math.cos(i * Math.PI / 3) * 60}
          cy={200 + Math.sin(i * Math.PI / 3) * 60}
          rx="40"
          ry="100"
          fill={colors.dustyRose}
          opacity={opacity * 1.2}
          transform={`rotate(${i * 60 + 30}, 200, 200)`}
        />
      ))}
      {/* Center */}
      <Circle cx="200" cy="200" r="50" fill={colors.sunKissedOchre} opacity={opacity * 1.5} />
      {/* Stamens */}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Circle
          key={`stamen-${i}`}
          cx={200 + Math.cos(i * Math.PI / 3) * 35}
          cy={200 + Math.sin(i * Math.PI / 3) * 35}
          r="6"
          fill={colors.sunKissedOchre}
          opacity={opacity * 2}
        />
      ))}
    </G>
  );

  const renderPansy = () => (
    <G transform={`translate(${pos.x}, ${pos.y}) scale(${size / 300})`}>
      {/* Top petals */}
      <Ellipse cx="150" cy="100" rx="80" ry="100" fill={colors.eveningPlum} opacity={opacity} />
      <Ellipse cx="150" cy="100" rx="70" ry="90" fill={colors.dustyRose} opacity={opacity * 1.2} />
      {/* Side petals */}
      <Ellipse cx="80" cy="180" rx="60" ry="80" fill={colors.eveningPlum} opacity={opacity} />
      <Ellipse cx="220" cy="180" rx="60" ry="80" fill={colors.eveningPlum} opacity={opacity} />
      {/* Bottom petals */}
      <Ellipse cx="150" cy="250" rx="50" ry="70" fill={colors.eveningPlum} opacity={opacity} />
      {/* Center */}
      <Circle cx="150" cy="180" r="40" fill={colors.sunKissedOchre} opacity={opacity * 1.5} />
      <Circle cx="150" cy="180" r="25" fill={colors.eveningPlum} opacity={opacity * 2} />
    </G>
  );

  const renderLotus = () => (
    <G transform={`translate(${pos.x}, ${pos.y}) scale(${size / 400})`}>
      {/* Outer petals */}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <Ellipse
          key={`lotus-outer-${i}`}
          cx={200 + Math.cos(i * Math.PI / 4) * 100}
          cy={200 + Math.sin(i * Math.PI / 4) * 100}
          rx="50"
          ry="120"
          fill={colors.dustyRose}
          opacity={opacity}
          transform={`rotate(${i * 45}, 200, 200)`}
        />
      ))}
      {/* Middle petals */}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <Ellipse
          key={`lotus-middle-${i}`}
          cx={200 + Math.cos(i * Math.PI / 4) * 60}
          cy={200 + Math.sin(i * Math.PI / 4) * 60}
          rx="40"
          ry="90"
          fill={colors.dustyRose}
          opacity={opacity * 1.2}
          transform={`rotate(${i * 45 + 22.5}, 200, 200)`}
        />
      ))}
      {/* Center */}
      <Circle cx="200" cy="200" r="45" fill={colors.sunKissedOchre} opacity={opacity * 1.8} />
      {/* Center details */}
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => (
        <Circle
          key={`lotus-center-${i}`}
          cx={200 + Math.cos(i * Math.PI / 6) * 25}
          cy={200 + Math.sin(i * Math.PI / 6) * 25}
          r="4"
          fill={colors.sunKissedOchre}
          opacity={opacity * 2.5}
        />
      ))}
    </G>
  );

  const renderMonstera = () => (
    <G transform={`translate(${pos.x}, ${pos.y}) scale(${size / 500})`}>
      {/* Main leaf shape */}
      <Path
        d="M 250,50 Q 280,150 300,250 Q 320,350 340,450 Q 360,550 380,650 Q 400,750 420,850 Q 440,950 460,1050 Q 480,1150 500,1250 Q 520,1350 540,1450 Q 560,1550 580,1650 Q 600,1750 620,1850 Q 640,1950 660,2050 Q 680,2150 700,2250 Q 720,2350 740,2450 Q 760,2550 780,2650 Q 800,2750 820,2850 Q 840,2950 860,3050 Q 880,3150 900,3250 Q 920,3350 940,3450 Q 960,3550 980,3650 Q 1000,3750 1020,3850 L 1020,50 Z"
        fill={colors.deepForest}
        opacity={opacity}
      />
      {/* Leaf holes */}
      <Ellipse cx="400" cy="800" rx="50" ry="70" fill={colors.background} opacity={0.9} />
      <Ellipse cx="500" cy="1200" rx="60" ry="80" fill={colors.background} opacity={0.9} />
      <Ellipse cx="600" cy="1600" rx="55" ry="75" fill={colors.background} opacity={0.9} />
      <Ellipse cx="700" cy="2000" rx="65" ry="85" fill={colors.background} opacity={0.9} />
      <Ellipse cx="800" cy="2400" rx="50" ry="70" fill={colors.background} opacity={0.9} />
      <Ellipse cx="900" cy="2800" rx="60" ry="80" fill={colors.background} opacity={0.9} />
    </G>
  );

  return (
    <View style={styles.container} pointerEvents="none">
      <Svg width={size * 1.5} height={size * 1.5} viewBox={`0 0 ${size * 1.5} ${size * 1.5}`}>
        {type === 'lily' && renderLily()}
        {type === 'pansy' && renderPansy()}
        {type === 'lotus' && renderLotus()}
        {type === 'monstera' && renderMonstera()}
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    zIndex: 0,
    overflow: 'hidden',
  },
});
