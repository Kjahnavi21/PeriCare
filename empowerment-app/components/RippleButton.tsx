import React, { useRef } from 'react';
import { Pressable, Animated, StyleSheet, View } from 'react-native';

interface RippleButtonProps {
  children: React.ReactNode;
  onPress: () => void;
  style?: any;
  rippleColor?: string;
}

/**
 * Button with gentle ripple effect like water
 * Japanese-inspired soft interaction
 */
export default function RippleButton({ children, onPress, style, rippleColor = '#C8D5B9' }: RippleButtonProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  const handlePressIn = () => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 0.95,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0.3,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handlePressOut = () => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  };

  return (
    <Animated.View style={[style, { transform: [{ scale: scaleAnim }] }]}>
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={{ flex: 1 }}
      >
        {children}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: rippleColor,
              opacity: opacityAnim,
              borderRadius: 8,
            },
          ]}
          pointerEvents="none"
        />
      </Pressable>
    </Animated.View>
  );
}
