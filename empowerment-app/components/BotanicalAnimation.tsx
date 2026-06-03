/**
 * Botanical Animation Component
 * Subtle animated botanical elements for backgrounds
 */
import React, { useEffect, useRef } from 'react';
import { Animated, View, StyleSheet } from 'react-native';
import Svg, { Path, Circle, G } from 'react-native-svg';
import { colors } from '../theme/colors';

interface BotanicalAnimationProps {
  type?: 'leaves' | 'petals' | 'vines';
  intensity?: 'low' | 'medium' | 'high';
}

export const BotanicalAnimation: React.FC<BotanicalAnimationProps> = ({ 
  type = 'leaves', 
  intensity = 'low' 
}) => {
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Gentle rotation animation
    Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 8000,
        useNativeDriver: true,
      })
    ).start();

    // Floating animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: 3000,
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 3000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const rotation = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const translateY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -10],
  });

  const renderLeaves = () => (
    <G>
      <Path
        d="M 50 50 Q 60 40 70 50 Q 60 60 50 50"
        fill={colors.sage}
        opacity={0.15}
      />
      <Path
        d="M 150 80 Q 160 70 170 80 Q 160 90 150 80"
        fill={colors.sageLight}
        opacity={0.15}
      />
      <Path
        d="M 250 60 Q 260 50 270 60 Q 260 70 250 60"
        fill={colors.forestGreen}
        opacity={0.1}
      />
    </G>
  );

  const renderPetals = () => (
    <G>
      <Circle cx="100" cy="100" r="8" fill={colors.dustyPink} opacity={0.1} />
      <Circle cx="200" cy="150" r="6" fill={colors.coral} opacity={0.1} />
      <Circle cx="300" cy="120" r="7" fill={colors.dustyPinkLight} opacity={0.1} />
    </G>
  );

  const renderVines = () => (
    <G>
      <Path
        d="M 50 50 Q 60 60 70 50 Q 80 60 90 50"
        stroke={colors.sage}
        strokeWidth="2"
        fill="none"
        opacity={0.1}
      />
      <Path
        d="M 200 100 Q 210 110 220 100 Q 230 110 240 100"
        stroke={colors.forestGreen}
        strokeWidth="2"
        fill="none"
        opacity={0.1}
      />
    </G>
  );

  const renderContent = () => {
    switch (type) {
      case 'petals':
        return renderPetals();
      case 'vines':
        return renderVines();
      default:
        return renderLeaves();
    }
  };

  return (
    <Animated.View
      style={[
        styles.container,
        {
          transform: [
            { rotate: rotation },
            { translateY },
          ],
        },
      ]}
    >
      <Svg width="100%" height="100%" viewBox="0 0 400 400">
        {renderContent()}
      </Svg>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: -1,
  },
});
