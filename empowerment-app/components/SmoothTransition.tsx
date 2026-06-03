/**
 * Smooth Transition Component
 * Provides smooth fade and slide transitions between screens
 */
import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

interface SmoothTransitionProps {
  children: React.ReactNode;
  duration?: number;
  type?: 'fade' | 'slide' | 'scale';
}

export const SmoothTransition: React.FC<SmoothTransitionProps> = ({ 
  children, 
  duration = 300,
  type = 'fade',
}) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration,
        useNativeDriver: true,
      }),
      type === 'slide' && Animated.timing(slideAnim, {
        toValue: 0,
        duration,
        useNativeDriver: true,
      }),
      type === 'scale' && Animated.timing(scaleAnim, {
        toValue: 1,
        duration,
        useNativeDriver: true,
      }),
    ].filter(Boolean) as Animated.CompositeAnimation[]).start();
  }, []);

  const getTransform = () => {
    switch (type) {
      case 'slide':
        return [{ translateY: slideAnim }];
      case 'scale':
        return [{ scale: scaleAnim }];
      default:
        return [];
    }
  };

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity: fadeAnim,
          transform: getTransform(),
        },
      ]}
    >
      {children}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
