import React, { useEffect, useRef } from 'react';
import { Animated, View, StyleSheet, Text } from 'react-native';

interface SakuraPetalsProps {
  count?: number;
  duration?: number;
}

/**
 * Falling sakura (cherry blossom) petals animation
 * Used for completing tasks or celebrating achievements
 */
export default function SakuraPetals({ count = 15, duration = 3000 }: SakuraPetalsProps) {
  const petals = Array.from({ length: count }, (_, i) => {
    const startX = Math.random() * 100;
    const endX = startX + (Math.random() - 0.5) * 30;
    const x = new Animated.Value(startX);
    const y = new Animated.Value(-10);
    const rotate = new Animated.Value(0);
    const opacity = new Animated.Value(1);
    const scale = new Animated.Value(0.8 + Math.random() * 0.4);

    const delay = Math.random() * 500;
    
    Animated.parallel([
      Animated.timing(x, {
        toValue: endX,
        duration: duration + Math.random() * 1000,
        useNativeDriver: false,
      }),
      Animated.timing(y, {
        toValue: 110,
        duration: duration + Math.random() * 1000,
        useNativeDriver: false,
      }),
      Animated.timing(rotate, {
        toValue: Math.random() * 360,
        duration: duration + Math.random() * 1000,
        useNativeDriver: false,
      }),
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: false,
        }),
      ]),
    ]).start();

    return { x, y, rotate, opacity, scale };
  });

  return (
    <View style={styles.container} pointerEvents="none">
      {petals.map((petal, i) => (
        <Animated.View
          key={i}
          style={[
            styles.petal,
            {
              left: petal.x.interpolate({
                inputRange: [0, 100],
                outputRange: ['0%', '100%'],
              }),
              transform: [
                { translateY: petal.y },
                { rotate: petal.rotate.interpolate({
                    inputRange: [0, 360],
                    outputRange: ['0deg', '360deg'],
                  }) },
                { scale: petal.scale },
              ],
              opacity: petal.opacity,
            },
          ]}
        >
          <Text style={styles.petalText}>🌸</Text>
        </Animated.View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 999,
    pointerEvents: 'none',
  },
  petal: {
    position: 'absolute',
    top: 0,
  },
  petalText: {
    fontSize: 20,
  },
});
