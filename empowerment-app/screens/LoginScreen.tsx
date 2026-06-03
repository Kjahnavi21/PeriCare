/**
 * Login Screen - Updated with botanical vintage modern theme
 */
import React, { useState } from 'react';
import { Box, VStack, Text, Input, Button, Link, HStack, Center } from 'native-base';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSignIn } from '@clerk/clerk-expo';
import { useNavigation } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { Animated } from 'react-native';

export default function LoginScreen() {
  const { signIn, setActive, isLoaded } = useSignIn();
  const navigation = useNavigation<any>();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [fadeAnim] = useState(new Animated.Value(0));

  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  const onSignIn = async () => {
    if (!isLoaded) return;
    setError('');
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const result = await signIn.create({ identifier: email, password });
      if (result.status === 'complete') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        await setActive({ session: result.createdSessionId });
      } else {
        setError('Sign-in incomplete. Please try again.');
      }
    } catch (err: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setError(err.errors?.[0]?.message || err.message || 'Sign in failed');
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
        <Box flex={1} px={6} py={10} justifyContent="center">
          <VStack space={8} alignItems="center">
            {/* Logo/Icon */}
            <Center>
              <Box
                w={24}
                h={24}
                rounded="full"
                bg={colors.primary + '20'}
                justifyContent="center"
                alignItems="center"
                mb={4}
                shadow={2}
                borderWidth={2}
                borderColor={colors.sage}
              >
                <MaterialCommunityIcons name="flower-outline" size={48} color={colors.primary} />
              </Box>
              <Text 
                fontSize="4xl" 
                fontWeight="800" 
                color={colors.foreground}
                style={{ fontFamily: fonts.heading }}
                mb={2}
              >
                PeriCare
              </Text>
              <Text 
                fontSize="md" 
                color={colors.mutedForeground}
                style={{ fontFamily: fonts.body }}
              >
                Welcome back to your wellness journey
              </Text>
            </Center>

            <VStack space={5} w="100%" maxW="400px">
              {error ? (
                <Box 
                  bg={colors.destructive + '20'} 
                  p={4} 
                  rounded="xl"
                  borderWidth={1}
                  borderColor={colors.destructive}
                >
                  <Text 
                    fontSize="sm" 
                    color={colors.destructiveForeground}
                    style={{ fontFamily: fonts.body }}
                  >
                    {error}
                  </Text>
                </Box>
              ) : null}

              <Input
                placeholder="Email"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                bg={colors.input}
                borderColor={colors.border}
                rounded="xl"
                size="lg"
                px={4}
                py={3}
                _focus={{ 
                  borderColor: colors.primary,
                  bg: colors.creamLight,
                }}
                leftElement={
                  <Box ml={3}>
                    <MaterialCommunityIcons name="email-outline" size={20} color={colors.mutedForeground} />
                  </Box>
                }
              />

              <Input
                placeholder="Password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                bg={colors.input}
                borderColor={colors.border}
                rounded="xl"
                size="lg"
                px={4}
                py={3}
                _focus={{ 
                  borderColor: colors.primary,
                  bg: colors.creamLight,
                }}
                leftElement={
                  <Box ml={3}>
                    <MaterialCommunityIcons name="lock-outline" size={20} color={colors.mutedForeground} />
                  </Box>
                }
              />

              <Button
                onPress={onSignIn}
                bg={colors.primary}
                _pressed={{ bg: colors.primary + 'DD' }}
                rounded="2xl"
                h={14}
                shadowColor={colors.plum}
                shadowOffset={{ width: 0, height: 4 }}
                shadowOpacity={0.3}
                shadowRadius={5}
                borderWidth={2}
                borderColor={colors.sage}
                isDisabled={!email || !password}
                _text={{ 
                  fontWeight: '700', 
                  color: colors.primaryForeground,
                  fontSize: 'lg',
                  fontFamily: fonts.bodySemiBold,
                }}
              >
                Sign In
              </Button>

              <HStack justifyContent="center" space={2} mt={2}>
                <Text 
                  color={colors.mutedForeground}
                  style={{ fontFamily: fonts.body }}
                >
                  Don't have an account?
                </Text>
                <Link 
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    navigation.navigate('Signup');
                  }} 
                  _text={{ 
                    color: colors.primary, 
                    fontWeight: '600',
                    fontFamily: fonts.bodySemiBold,
                  }}
                >
                  Sign up
                </Link>
              </HStack>
            </VStack>
          </VStack>
        </Box>
      </Animated.View>
    </SafeAreaView>
  );
}
