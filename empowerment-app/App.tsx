import React, { Component, ErrorInfo, ReactNode, useState, useEffect } from 'react';
import { NativeBaseProvider, Box, VStack, Text, Spinner, Center } from 'native-base';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ClerkProvider, useAuth } from '@clerk/clerk-expo';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFonts } from 'expo-font';
// Import tokenCache - Expo handles .web.ts automatically
import { tokenCache } from './tokenCache';
import { colors } from './theme/colors';
import { fontConfig } from './theme/fonts';
import HomeScreen from './screens/HomeScreen';
import CycleScreen from './screens/CycleScreen';
import InsightsScreen from './screens/InsightsScreen';
import ChatScreen from './screens/ChatScreen';
import LoginScreen from './screens/LoginScreen';
import SignupScreen from './screens/SignupScreen';
import MainLayout from './components/MainLayout';

const AuthStack = createNativeStackNavigator();
const MainStack = createNativeStackNavigator();

// Error Boundary Component
class ErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; error: Error | null }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('App Error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <NativeBaseProvider>
        <Box flex={1} bg={colors.background} justifyContent="center" alignItems="center" p={8}>
          <VStack space={4} alignItems="center">
            <Text fontSize="xl" fontWeight="700" color={colors.foreground} textAlign="center">
              Something went wrong
            </Text>
            <Text fontSize="sm" color={colors.mutedForeground} textAlign="center">
              {this.state.error?.message || 'Unknown error'}
            </Text>
            <Text fontSize="xs" color={colors.mutedForeground} textAlign="center" mt={4}>
              Check the console for details
            </Text>
          </VStack>
        </Box>
        </NativeBaseProvider>
      );
    }

    return this.props.children;
  }
}

// Wrapper components to add MainLayout to each screen
// HomeScreen already includes MainLayout
const HomeScreenWithLayout = () => <HomeScreen />;
const CycleScreenWithLayout = () => (
  <MainLayout>
    <CycleScreen />
  </MainLayout>
);
const InsightsScreenWithLayout = () => (
  <MainLayout>
    <InsightsScreen />
  </MainLayout>
);
const ChatScreenWithLayout = () => (
  <MainLayout>
    <ChatScreen />
  </MainLayout>
);

function MainNavigator() {
  return (
    <MainStack.Navigator
      id="main-stack"
      screenOptions={{
        headerShown: false,
      }}
    >
      <MainStack.Screen name="Home" component={HomeScreenWithLayout} />
      <MainStack.Screen name="Cycle" component={CycleScreenWithLayout} />
      <MainStack.Screen name="Insights" component={InsightsScreenWithLayout} />
      <MainStack.Screen name="Luna" component={ChatScreenWithLayout} />
    </MainStack.Navigator>
  );
}

function AuthNavigator() {
  return (
    <AuthStack.Navigator id="auth-stack" screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="Signup" component={SignupScreen} />
    </AuthStack.Navigator>
  );
}

function RootNavigator() {
  try {
    const { isSignedIn, isLoaded } = useAuth();
    
    if (!isLoaded) {
      return (
        <Box flex={1} bg={colors.background} justifyContent="center" alignItems="center">
          <Text color={colors.foreground}>Loading...</Text>
        </Box>
      );
    }
    
    if (isSignedIn) return <MainNavigator />;
    return <AuthNavigator />;
  } catch (error: any) {
    return (
        <Box flex={1} bg={colors.background} justifyContent="center" alignItems="center" p={8}>
          <VStack space={2} alignItems="center">
          <Text fontSize="lg" fontWeight="700" color={colors.foreground}>
            Authentication Error
          </Text>
          <Text fontSize="sm" color={colors.mutedForeground} textAlign="center">
            {error?.message || 'Failed to initialize authentication'}
          </Text>
        </VStack>
      </Box>
    );
  }
}

// Get Clerk publishable key - in production, this should be set via environment variable
const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY || '';
if (!publishableKey) {
  console.error('❌ EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY is not set!');
  console.error('This will cause the app to show a configuration error screen.');
}

export default function App() {
  console.log('App rendering...', { publishableKey: publishableKey ? 'SET' : 'MISSING' });
  
  if (!publishableKey) {
    return (
      <NativeBaseProvider>
        <Box flex={1} bg={colors.background} justifyContent="center" alignItems="center" p={8}>
          <VStack space={4} alignItems="center">
            <Text fontSize="xl" fontWeight="700" color={colors.foreground} textAlign="center">
              Configuration Error
            </Text>
            <Text fontSize="sm" color={colors.mutedForeground} textAlign="center">
              EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY is not set.{'\n'}
              Please add it to your .env file.
            </Text>
          </VStack>
        </Box>
      </NativeBaseProvider>
    );
  }

  try {
    return (
      <ErrorBoundary>
        <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
          <NativeBaseProvider>
            <NavigationContainer>
              <RootNavigator />
            </NavigationContainer>
          </NativeBaseProvider>
        </ClerkProvider>
      </ErrorBoundary>
    );
  } catch (error: any) {
    console.error('App initialization error:', error);
    return (
      <NativeBaseProvider>
        <Box flex={1} bg={colors.background} justifyContent="center" alignItems="center" p={8}>
          <VStack space={4} alignItems="center">
            <Text fontSize="xl" fontWeight="700" color={colors.foreground} textAlign="center">
              Initialization Error
            </Text>
            <Text fontSize="sm" color={colors.mutedForeground} textAlign="center">
              {error?.message || 'Failed to start app'}
            </Text>
          </VStack>
        </Box>
      </NativeBaseProvider>
    );
  }
}
