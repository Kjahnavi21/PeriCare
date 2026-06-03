import React from 'react';
import { Box, VStack, HStack, Pressable, Text } from 'native-base';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAuth, useClerk } from '@clerk/clerk-expo';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import * as Haptics from 'expo-haptics';

interface MainLayoutProps {
  children: React.ReactNode;
}

interface NavItem {
  name: string;
  icon: string;
  label: string;
  route: string;
}

const navItems: NavItem[] = [
  { name: 'Today', icon: 'home', label: 'Today', route: 'Home' },
  { name: 'Cycle', icon: 'calendar-heart', label: 'Cycle', route: 'Cycle' },
  { name: 'Insights', icon: 'chart-line', label: 'Insights', route: 'Insights' },
  { name: 'Companion', icon: 'message-text', label: 'Chat with Lily', route: 'Luna' },
];

export default function MainLayout({ children }: MainLayoutProps) {
  const navigation = useNavigation<any>();
  const route = useRoute();
  const { signOut } = useClerk();

  const currentRoute = route.name;
  const isActive = (routeName: string) => currentRoute === routeName;

  // Get time-based greeting
  const getTimeBasedGreeting = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) {
      return 'Good morning';
    } else if (hour >= 12 && hour < 17) {
      return 'Good afternoon';
    } else {
      return 'Good evening';
    }
  };

  const handleNavigate = (routeName: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate(routeName);
  };

  const handleSignOut = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await signOut();
  };

  return (
    <Box flex={1} flexDirection="row" bg={colors.background}>
      {/* Left Vertical Navigation Sidebar */}
      <Box
        w={200}
        bg={colors.background}
        borderRightWidth={1}
        borderRightColor={colors.border}
        pt={8}
        px={4}
      >
        <VStack space={6} flex={1}>
          {/* App Title & Greeting - Hierarchy */}
          <VStack space={1} px={4} mb={4} alignItems="flex-start">
            <Text
              fontSize="4xl"
              fontWeight="800"
              color={colors.foreground}
              style={{ fontFamily: fonts.heading }}
              lineHeight={48}
            >
              PeriCare
            </Text>
            <Text
              fontSize="xs"
              fontWeight="500"
              color={colors.mutedForeground}
              style={{ fontFamily: fonts.body }}
              mt={-0.5}
            >
              {getTimeBasedGreeting()}!
            </Text>
          </VStack>

          {/* Navigation Items */}
          <VStack space={2} flex={1}>
            {navItems.map((item) => {
              const active = isActive(item.route);
              return (
                <Pressable
                  key={item.name}
                  onPress={() => handleNavigate(item.route)}
                  _pressed={{ opacity: 0.7 }}
                >
                  <HStack
                    alignItems="center"
                    space={3}
                    px={4}
                    py={3}
                    rounded="xl"
                    bg={active ? colors.pink + '60' : 'transparent'}
                    borderWidth={active ? 0 : 0}
                  >
                    <MaterialCommunityIcons
                      name={item.icon as any}
                      size={22}
                      color={active ? colors.foreground : colors.mutedForeground}
                    />
                    <Text
                      fontSize="md"
                      fontWeight={active ? '700' : '500'}
                      color={active ? colors.foreground : colors.mutedForeground}
                      style={{ fontFamily: active ? fonts.bodySemiBold : fonts.body }}
                    >
                      {item.label}
                    </Text>
                  </HStack>
                </Pressable>
              );
            })}
          </VStack>

          {/* Sign Out Button */}
          <Pressable
            onPress={handleSignOut}
            _pressed={{ opacity: 0.7 }}
            mb={4}
          >
            <HStack
              alignItems="center"
              space={3}
              px={4}
              py={3}
              rounded="xl"
            >
              <MaterialCommunityIcons
                name="logout"
                size={22}
                color={colors.mutedForeground}
              />
              <Text
                fontSize="md"
                fontWeight="500"
                color={colors.mutedForeground}
                style={{ fontFamily: fonts.body }}
              >
                Sign Out
              </Text>
            </HStack>
          </Pressable>
        </VStack>
      </Box>

      {/* Main Content Area */}
      <Box flex={1}>
        {children}
      </Box>
    </Box>
  );
}
