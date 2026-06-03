/**
 * Glass Button Component - Glassmorphism effect
 * Semi-transparent with backdrop blur and soft borders
 */
import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { Box, Text, HStack } from 'native-base';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';

interface GlassButtonProps {
  children: React.ReactNode;
  onPress: () => void;
  disabled?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  variant?: 'primary' | 'secondary';
  fullWidth?: boolean;
  rounded?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
}

export const GlassButton: React.FC<GlassButtonProps> = ({
  children,
  onPress,
  disabled = false,
  leftIcon,
  rightIcon,
  variant = 'primary',
  fullWidth = false,
  rounded = 'xl',
  ...props
}) => {
  const bgColor = variant === 'primary' ? colors.pink : colors.peach;
  const roundedValue = rounded === 'full' ? 9999 : rounded === 'xl' ? 16 : rounded === 'lg' ? 12 : rounded === 'md' ? 8 : 4;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.container,
        fullWidth && styles.fullWidth,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
      {...props}
    >
      <Box
        style={[
          styles.glassContainer,
          { borderRadius: roundedValue },
          { backgroundColor: bgColor + '40' }, // 40 = ~25% opacity
        ]}
        borderWidth={1.5}
        borderColor={bgColor + '60'} // 60 = ~37% opacity
        px={6}
        py={3.5}
      >
        <HStack alignItems="center" justifyContent="center" space={2}>
          {leftIcon && <Box>{leftIcon}</Box>}
          <Text
            fontSize="md"
            fontWeight="600"
            color={colors.foreground}
            style={{ fontFamily: fonts.bodySemiBold }}
          >
            {children}
          </Text>
          {rightIcon && <Box>{rightIcon}</Box>}
        </HStack>
      </Box>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
  fullWidth: {
    width: '100%',
  },
  disabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.8,
  },
  glassContainer: {
    overflow: 'hidden',
    // Backdrop blur will be handled by BlurView if available
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
});
