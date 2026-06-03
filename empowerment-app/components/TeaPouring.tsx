import React, { useEffect, useRef } from 'react';
import { Animated, View, StyleSheet, Text } from 'react-native';
import Svg, { Path, Circle, Ellipse } from 'react-native-svg';

interface TeaPouringProps {
  size?: number;
}

/**
 * Tea pouring animation for loading states
 * Japanese-inspired calming loading indicator
 */
export default function TeaPouring({ size = 60 }: TeaPouringProps) {
  const pourAnim = useRef(new Animated.Value(0)).current;
  const steamAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Continuous pouring animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pourAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: false,
        }),
        Animated.timing(pourAnim, {
          toValue: 0,
          duration: 1500,
          useNativeDriver: false,
        }),
      ])
    ).start();

    // Steam animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(steamAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: false,
        }),
        Animated.timing(steamAnim, {
          toValue: 0,
          duration: 2000,
          useNativeDriver: false,
        }),
      ])
    ).start();
  }, []);

  const pourY = pourAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, size * 0.3],
  });

  const steamOpacity = steamAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.3, 0.8, 0.3],
  });

  const steamY = steamAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -size * 0.2],
  });

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        {/* Teapot */}
        <Ellipse cx="50" cy="60" rx="25" ry="20" fill="#D4A5A5" opacity={0.6} />
        <Path
          d="M30 50 Q30 40 40 40 L60 40 Q70 40 70 50"
          stroke="#D4A5A5"
          strokeWidth="3"
          fill="none"
        />
        <Path
          d="M70 50 Q75 45 80 50 L80 60 Q75 65 70 60"
          stroke="#D4A5A5"
          strokeWidth="2"
          fill="none"
        />
        
        {/* Pouring tea */}
        <Animated.View
          style={{
            transform: [{ translateY: pourY }],
          }}
        >
          <Path
            d="M50 50 Q45 60 50 70 Q55 60 50 50"
            stroke="#E8D4A2"
            strokeWidth="2"
            fill="#E8D4A2"
            opacity={0.7}
          />
        </Animated.View>

        {/* Cup */}
        <Path
          d="M40 75 L40 90 L60 90 L60 75"
          stroke="#C8D5B9"
          strokeWidth="2"
          fill="#C8D5B9"
          opacity={0.5}
        />
        <Ellipse cx="50" cy="75" rx="10" ry="3" fill="#E8D4A2" opacity={0.6} />

        {/* Steam */}
        <Animated.View
          style={{
            opacity: steamOpacity,
            transform: [{ translateY: steamY }],
          }}
        >
          <Path
            d="M45 70 Q43 65 45 60"
            stroke="#E0DDD8"
            strokeWidth="2"
            fill="none"
            opacity={0.5}
          />
          <Path
            d="M50 70 Q50 65 50 60"
            stroke="#E0DDD8"
            strokeWidth="2"
            fill="none"
            opacity={0.5}
          />
          <Path
            d="M55 70 Q57 65 55 60"
            stroke="#E0DDD8"
            strokeWidth="2"
            fill="none"
            opacity={0.5}
          />
        </Animated.View>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
