import React from 'react';
import { Box, VStack, Pressable, Text, HStack } from 'native-base';
import { MaterialCommunityIcons } from '@expo/vector-icons';

// Bloom App - Warm, supportive color palette
const colors = {
  bg: '#FAF8F3',
  card: '#FFFFFF',
  darkText: '#3A4D39',
  mutedText: '#707A6D',
  sage: '#8BA888',
  active: '#8BA888',
  activeText: '#3A4D39',
  border: '#F2EDE4',
};

interface NavItem {
  name: string;
  icon: string;
  label: string;
}

const navItems: NavItem[] = [
  { name: 'Home', icon: 'home-outline', label: 'Home' },
  { name: 'Cycle', icon: 'calendar-heart', label: 'Cycle Tracker' },
  { name: 'Insights', icon: 'chart-line', label: 'Insights' },
  { name: 'Chat', icon: 'message-text-outline', label: 'Chat' },
];

interface VerticalNavProps {
  currentScreen: string;
  onNavigate: (screen: string) => void;
}

export default function VerticalNav({ currentScreen, onNavigate }: VerticalNavProps) {
  return (
    <Box
      w={200}
      bg={colors.bg}
      borderRightWidth={1}
      borderRightColor={colors.border}
      h="100%"
      pt={8}
      px={4}
    >
      <VStack space={3}>
        {navItems.map((item) => {
          const isActive = currentScreen === item.name;
          return (
            <Pressable
              key={item.name}
              onPress={() => onNavigate(item.name)}
              _pressed={{ opacity: 0.7 }}
            >
              <HStack
                alignItems="center"
                space={4}
                px={5}
                py={4}
                rounded="2xl"
                bg={isActive ? colors.active : 'transparent'}
                borderWidth={isActive ? 0 : 0}
              >
                <MaterialCommunityIcons
                  name={item.icon as any}
                  size={26}
                  color={isActive ? colors.darkText : colors.mutedText}
                />
                <Text
                  fontSize="md"
                  fontWeight={isActive ? '700' : '500'}
                  color={isActive ? colors.darkText : colors.mutedText}
                >
                  {item.label}
                </Text>
              </HStack>
            </Pressable>
          );
        })}
      </VStack>
    </Box>
  );
}
