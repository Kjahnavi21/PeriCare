/**
 * Lily the Goose - PeriCare Mascot Icon
 * Simple version first - will be enhanced with 3D later
 */
import React from 'react';
import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import { colors } from '../theme/colors';

interface LilyIconProps {
  onPress?: () => void;
  size?: number;
}

export const LilyIcon: React.FC<LilyIconProps> = ({ onPress, size = 50 }) => {
  const Container = onPress ? TouchableOpacity : View;
  
  return (
    <Container 
      onPress={onPress} 
      style={[styles.container, { width: size, height: size }]}
      activeOpacity={0.7}
    >
      <View style={[styles.placeholder, { width: size, height: size, borderRadius: size / 2 }]}>
        <Text style={[styles.emoji, { fontSize: size * 0.5 }]}>🦢</Text>
      </View>
    </Container>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholder: {
    backgroundColor: colors.dustyPinkLight,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.plum,
    shadowColor: colors.plum,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  emoji: {
    textAlign: 'center',
  },
});
