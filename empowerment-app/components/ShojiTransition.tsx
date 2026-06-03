import React, { useEffect, useRef } from 'react';
import { Animated, View, StyleSheet } from 'react-native';
import Svg, { Rect, Line } from 'react-native-svg';

interface ShojiTransitionProps {
  visible: boolean;
  onComplete?: () => void;
  direction?: 'left' | 'right';
}

/**
 * Shoji screen sliding transition animation
 * Mimics traditional Japanese sliding screen doors
 */
export default function ShojiTransition({ visible, onComplete, direction = 'right' }: ShojiTransitionProps) {
  const slideAnim = useRef(new Animated.Value(visible ? 0 : 1)).current;
  const opacityAnim = useRef(new Animated.Value(visible ? 1 : 0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start(() => {
        if (onComplete) onComplete();
      });
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  const translateX = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: direction === 'right' ? [0, 300] : [0, -300],
  });

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity: opacityAnim,
          transform: [{ translateX }],
        },
      ]}
      pointerEvents="none"
    >
      {/* Shoji screen pattern */}
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        {/* Vertical lines (shoji frame) */}
        {[0, 1, 2, 3, 4].map((i) => (
          <Line
            key={i}
            x1={`${20 + i * 20}%`}
            y1="0%"
            x2={`${20 + i * 20}%`}
            y2="100%"
            stroke="#E0DDD8"
            strokeWidth="1"
            opacity={0.6}
          />
        ))}
        {/* Horizontal lines */}
        {[0, 1, 2, 3].map((i) => (
          <Line
            key={i}
            x1="0%"
            y1={`${25 + i * 25}%`}
            x2="100%"
            y2={`${25 + i * 25}%`}
            stroke="#E0DDD8"
            strokeWidth="1"
            opacity={0.4}
          />
        ))}
        {/* Paper background */}
        <Rect x="0" y="0" width="100%" height="100%" fill="#F5F1E8" opacity={0.95} />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
  },
});
