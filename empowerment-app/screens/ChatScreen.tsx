import React, { useState, useRef, useEffect } from 'react';
import {
  Box,
  VStack,
  Text,
  HStack,
  ScrollView,
  Input,
  Pressable,
  KeyboardAvoidingView,
  Spinner,
} from 'native-base';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Animated, Platform, Keyboard } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useAuthFetch } from '../hooks/useAuthFetch';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { BotanicalBackground } from '../components/BotanicalBackground';
import { LargeFlowerDecoration } from '../components/LargeFlowerDecoration';
import Svg, { Path, Ellipse, Rect, Circle, G, Defs, LinearGradient, Stop } from 'react-native-svg';

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'ai';
  timestamp: Date;
}

// Conversation starters
const CONVERSATION_STARTERS = [
  "Why was my energy low last week?",
  "Tell me about my cycle phase",
  "How am I doing this month?",
  "What can help with hot flashes?",
  "I'm feeling frustrated today",
];

// Animated Typing Dots Component
const TypingDots = () => {
  const [dot1] = useState(new Animated.Value(0));
  const [dot2] = useState(new Animated.Value(0));
  const [dot3] = useState(new Animated.Value(0));

  useEffect(() => {
    const animate = (dot: Animated.Value, delay: number) => {
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(dot, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.timing(dot, {
            toValue: 0,
            duration: 400,
            useNativeDriver: true,
          }),
        ])
      ).start();
    };

    animate(dot1, 0);
    animate(dot2, 200);
    animate(dot3, 400);
  }, []);

  return (
    <HStack space={1.5} alignItems="center">
      <Animated.View style={{ opacity: dot1 }}>
        <Box w={2.5} h={2.5} rounded="full" bg={colors.primary} />
      </Animated.View>
      <Animated.View style={{ opacity: dot2 }}>
        <Box w={2.5} h={2.5} rounded="full" bg={colors.primary} />
      </Animated.View>
      <Animated.View style={{ opacity: dot3 }}>
        <Box w={2.5} h={2.5} rounded="full" bg={colors.primary} />
      </Animated.View>
      <Text fontSize="xs" color={colors.mutedForeground} ml={2} fontWeight="500">
        Lily is typing...
      </Text>
    </HStack>
  );
};

// Clear Recognizable Goose - Centered beak, front-facing view
const GooseAvatar = ({ size = 48 }: { size?: number }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      {/* Head - Large white oval */}
      <Ellipse cx="32" cy="28" rx="20" ry="22" fill="#FFFFFF" />
      
      {/* Head shading for depth - right side */}
      <Path
        d="M 32 6 Q 48 10 50 28 Q 48 46 32 50 L 32 6 Z"
        fill="#F5F5F5"
        opacity="0.4"
      />
      
      {/* Neck - connects to body */}
      <Ellipse cx="32" cy="48" rx="14" ry="10" fill="#FFFFFF" />
      
      {/* Neck shading */}
      <Path
        d="M 32 38 Q 44 42 44 48 Q 42 54 32 58 L 32 38 Z"
        fill="#F5F5F5"
        opacity="0.3"
      />
      
      {/* Left eye - solid black with white highlight */}
      <Circle cx="24" cy="24" r="3.5" fill="#1A1A1A" />
      <Circle cx="25.2" cy="22.8" r="1.3" fill="#FFFFFF" />
      
      {/* Right eye - solid black with white highlight */}
      <Circle cx="40" cy="24" r="3.5" fill="#1A1A1A" />
      <Circle cx="41.2" cy="22.8" r="1.3" fill="#FFFFFF" />
      
      {/* Beak - CENTERED, pointing forward/down */}
      {/* Top part of beak */}
      <Path
        d="M 28 34 Q 28 32 32 32 Q 36 32 36 34 L 34 40 Q 33 42 32 42 Q 31 42 30 40 Z"
        fill="#FF9D42"
      />
      
      {/* Bottom part of beak - slightly smaller */}
      <Path
        d="M 30 40 Q 31 41 32 41 Q 33 41 34 40 L 33 43 Q 32.5 44 32 44 Q 31.5 44 31 43 Z"
        fill="#E87D2E"
      />
      
      {/* Beak highlight on top */}
      <Path
        d="M 29 33 Q 30 32 32 32 Q 34 32 35 33 Q 34 33.5 32 33.5 Q 30 33.5 29 33 Z"
        fill="#FFB366"
        opacity="0.7"
      />
      
      {/* Nostril dots on beak */}
      <Circle cx="30" cy="36" r="0.8" fill="#D67D35" />
      <Circle cx="34" cy="36" r="0.8" fill="#D67D35" />
      
      {/* Cute feather tufts on top of head */}
      <Path
        d="M 28 8 Q 30 4 32 4 Q 34 4 36 8"
        stroke="#E8E8E8"
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
      />
      <Path
        d="M 26 11 Q 30 6 32 6 Q 34 6 38 11"
        stroke="#E8E8E8"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
      
      {/* Small cheek blush for cuteness (optional) */}
      <Ellipse cx="18" cy="30" rx="3" ry="2" fill="#FFB6C1" opacity="0.3" />
      <Ellipse cx="46" cy="30" rx="3" ry="2" fill="#FFB6C1" opacity="0.3" />
    </Svg>
  );
};

export default function ChatScreen() {
  const { authFetch } = useAuthFetch();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showStarters, setShowStarters] = useState(true);
  const [loading, setLoading] = useState(true);
  const scrollViewRef = useRef<any>(null);
  const [fadeAnim] = useState(new Animated.Value(0));
  const [messageAnims] = useState<{ [key: string]: Animated.Value }>({});
  const [floatAnim] = useState(new Animated.Value(0));

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
    
    // Floating animation for header avatar
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    ).start();
    
    loadChatHistory();
  }, []);

  const loadChatHistory = async () => {
    try {
      const res = await authFetch('/api/chat/history');
      if (res.ok) {
        const json = await res.json();
        const history = json?.data || [];
        
        if (history.length === 0) {
          setMessages([{
            id: '1',
            text: "Hi! I'm Lily. I'm here to help you understand your patterns, answer questions about perimenopause, and provide support. I use your actual data to give you personalized insights. How can I help you today?",
            sender: 'ai',
            timestamp: new Date(),
          }]);
        } else {
          const formattedMessages = history.map((msg: any, idx: number) => ({
            id: idx.toString(),
            text: msg.content,
            sender: msg.role === 'user' ? 'user' : 'ai',
            timestamp: msg.timestamp ? new Date(msg.timestamp) : new Date(),
          }));
          setMessages(formattedMessages);
        }
      }
    } catch (_) {
      setMessages([{
        id: '1',
        text: "Hi! I'm Lily. I'm here to help you understand your patterns, answer questions about perimenopause, and provide support. I use your actual data to give you personalized insights. How can I help you today?",
        sender: 'ai',
        timestamp: new Date(),
      }]);
    }
    setLoading(false);
  };

  useEffect(() => {
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [messages, isTyping]);

  const animateMessage = (messageId: string) => {
    if (!messageAnims[messageId]) {
      messageAnims[messageId] = new Animated.Value(0);
    }
    Animated.spring(messageAnims[messageId], {
      toValue: 1,
      tension: 80,
      friction: 10,
      useNativeDriver: true,
    }).start();
  };

  const sendMessage = async (text: string) => {
    if (!text.trim()) return;

    // Haptic feedback for better UX
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const userMessage: Message = {
      id: Date.now().toString(),
      text: text.trim(),
      sender: 'user',
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsTyping(true);
    setShowStarters(false);
    Keyboard.dismiss();

    animateMessage(userMessage.id);

    try {
      const res = await authFetch('/api/chat/message', {
        method: 'POST',
        body: JSON.stringify({ message: text }),
      });

      if (res.ok) {
        const data = await res.json();
        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          text: data.message || "I'm here to help!",
          sender: 'ai',
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, aiMessage]);
        animateMessage(aiMessage.id);
        // Haptic feedback when response arrives
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        throw new Error('Failed to get response');
      }
    } catch (error: any) {
      console.error('Error sending message:', error);
      let errorText = "I'm having trouble connecting right now. Please try again in a moment.";
      
      if (error?.message?.includes('Cannot connect to backend')) {
        errorText = "Cannot connect to backend server. Make sure the backend is running on port 5000.";
      } else if (error?.message?.includes('Failed to fetch')) {
        errorText = "Network error. Please check your connection and ensure the backend server is running.";
      }
      
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: errorText,
        sender: 'ai',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
      // Haptic feedback for error
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsTyping(false);
    }
  };

  const handleStarterPress = (starter: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    sendMessage(starter);
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      {/* Maximalist Botanical Background */}
      <BotanicalBackground variant="chat" opacity={0.15} />
      <LargeFlowerDecoration type="pansy" size={400} position="top-right" opacity={0.18} />
      <LargeFlowerDecoration type="monstera" size={450} position="bottom-left" opacity={0.15} />
      <LargeFlowerDecoration type="lily" size={380} position="top-left" opacity={0.12} />
      
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1, zIndex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <VStack flex={1}>
          {/* Header with Lily Banner - Larger with More Vertical Space */}
          <Box 
            bg={colors.card + 'CC'} 
            px={6} 
            py={8} 
            shadow={4} 
            zIndex={10}
            borderBottomWidth={1}
            borderBottomColor={colors.border + '30'}
          >
            <HStack alignItems="center" space={5}>
              <Animated.View
                style={{
                  transform: [
                    {
                      translateY: floatAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, -5],
                      }),
                    },
                  ],
                }}
              >
                <Box
                  w={40}
                  h={40}
                  rounded="full"
                  bg="#E8B4D4"
                  justifyContent="center"
                  alignItems="center"
                  shadow={4}
                  borderWidth={3}
                  borderColor={colors.card}
                >
                  <GooseAvatar size={120} />
                </Box>
              </Animated.View>
              <VStack flex={1}>
                <Text 
                  fontSize="2xl" 
                  fontWeight="800" 
                  color={colors.foreground}
                  style={{ fontFamily: fonts.heading }}
                >
                  Lily
                </Text>
                <HStack space={2} alignItems="center" mt={0.5}>
                  <Box w={2.5} h={2.5} rounded="full" bg="#4ADE80">
                    <Box w={2.5} h={2.5} rounded="full" bg="#4ADE80" opacity={0.5} 
                      style={{ 
                        position: 'absolute',
                        transform: [{ scale: 1.5 }]
                      }} 
                    />
                  </Box>
                  <Text 
                    fontSize="sm" 
                    color={colors.mutedForeground} 
                    fontWeight="600"
                    style={{ fontFamily: fonts.body }}
                  >
                    Your wellness companion
                  </Text>
                </HStack>
              </VStack>
            </HStack>
          </Box>

          {/* Messages Area */}
          <ScrollView
            ref={scrollViewRef}
            flex={1}
            px={4}
            py={5}
            showsVerticalScrollIndicator={false}
            bg={colors.background}
          >
            <VStack space={4}>
              {messages.map((message, index) => {
                const scale = messageAnims[message.id] || new Animated.Value(1);
                const isFirstAiMessage = message.sender === 'ai' && (index === 0 || messages[index - 1]?.sender !== 'ai');
                
                return (
                  <Animated.View
                    key={message.id}
                    style={{
                      transform: [
                        { scale },
                        {
                          translateX: scale.interpolate({
                            inputRange: [0, 1],
                            outputRange: [message.sender === 'user' ? 50 : -50, 0],
                          }),
                        },
                      ],
                      opacity: scale,
                      alignSelf: message.sender === 'user' ? 'flex-end' : 'flex-start',
                      maxWidth: '82%',
                    }}
                  >
                    {message.sender === 'ai' && isFirstAiMessage && (
                      <HStack space={2} mb={2} ml={1} alignItems="center">
                        <Box
                          w={7}
                          h={7}
                          rounded="full"
                          bg="#E8B4D4"
                          justifyContent="center"
                          alignItems="center"
                          shadow={2}
                          borderWidth={1.5}
                          borderColor={colors.card}
                        >
                          <GooseAvatar size={28} />
                        </Box>
                        <Text 
                          fontSize="xs" 
                          color={colors.mutedForeground} 
                          fontWeight="700"
                          style={{ fontFamily: fonts.body }}
                          letterSpacing={0.3}
                        >
                          LILY
                        </Text>
                      </HStack>
                    )}
                    
                    <Box
                      bg={message.sender === 'user' ? colors.primary : colors.card}
                      rounded="2xl"
                      roundedTopLeft={message.sender === 'ai' ? 'md' : '2xl'}
                      roundedTopRight={message.sender === 'user' ? 'md' : '2xl'}
                      px={5}
                      py={4}
                      shadow={message.sender === 'user' ? 4 : 2}
                      borderWidth={message.sender === 'ai' ? 1.5 : 0}
                      borderColor={message.sender === 'ai' ? colors.border + '50' : 'transparent'}
                    >
                      <Text
                        fontSize="md"
                        color={message.sender === 'user' ? colors.card : colors.foreground}
                        lineHeight="22"
                        style={{ fontFamily: fonts.body }}
                      >
                        {message.text}
                      </Text>
                      <Text
                        fontSize="2xs"
                        color={message.sender === 'user' 
                          ? colors.card + 'BB' 
                          : colors.mutedForeground
                        }
                        mt={2}
                        fontWeight="500"
                        style={{ fontFamily: fonts.body }}
                      >
                        {formatTime(message.timestamp)}
                      </Text>
                    </Box>
                  </Animated.View>
                );
              })}

              {/* Enhanced Typing Indicator with Animation */}
              {isTyping && (
                <HStack space={2} alignSelf="flex-start" maxW="82%">
                  <Box
                    w={7}
                    h={7}
                    rounded="full"
                    bg="#E8B4D4"
                    justifyContent="center"
                    alignItems="center"
                    shadow={2}
                    borderWidth={1.5}
                    borderColor={colors.card}
                  >
                    <GooseAvatar size={28} />
                  </Box>
                  <Box
                    bg={colors.card + 'CC'}
                    rounded="2xl"
                    roundedTopLeft="md"
                    px={5}
                    py={4}
                    shadow={2}
                    borderWidth={1.5}
                    borderColor={colors.border + '50'}
                  >
                    <TypingDots />
                  </Box>
                </HStack>
              )}

              {/* Enhanced Conversation Starters */}
              {showStarters && messages.length === 1 && (
                <Animated.View style={{ opacity: fadeAnim }}>
                  <Box mt={6}>
                    <Text 
                      fontSize="xs" 
                      color={colors.mutedForeground} 
                      mb={4} 
                      fontWeight="700"
                      letterSpacing={0.5}
                      style={{ fontFamily: fonts.body }}
                    >
                      💬 TRY ASKING:
                    </Text>
                    <VStack space={3}>
                      {CONVERSATION_STARTERS.map((starter, index) => (
                        <Pressable 
                          key={index} 
                          onPress={() => handleStarterPress(starter)}
                          _pressed={{ opacity: 0.6 }}
                        >
                          {({ isPressed }) => (
                            <Box
                              bg={colors.card + 'CC'}
                              rounded="xl"
                              p={4}
                              borderWidth={1.5}
                              borderColor={isPressed ? colors.primary : colors.border + '60'}
                              shadow={isPressed ? 3 : 1}
                              style={{
                                transform: [{ scale: isPressed ? 0.98 : 1 }]
                              }}
                            >
                              <HStack space={3} alignItems="center">
                                <Box
                                  w={9}
                                  h={9}
                                  rounded="lg"
                                  bg={colors.primary + '15'}
                                  justifyContent="center"
                                  alignItems="center"
                                >
                                  <MaterialCommunityIcons
                                    name="chat-question-outline"
                                    size={18}
                                    color={colors.primary}
                                  />
                                </Box>
                                <Text 
                                  fontSize="sm" 
                                  color={colors.foreground} 
                                  flex={1}
                                  fontWeight="500"
                                  style={{ fontFamily: fonts.body }}
                                >
                                  {starter}
                                </Text>
                                <MaterialCommunityIcons
                                  name="chevron-right"
                                  size={20}
                                  color={colors.mutedForeground}
                                />
                              </HStack>
                            </Box>
                          )}
                        </Pressable>
                      ))}
                    </VStack>
                  </Box>
                </Animated.View>
              )}

              <Box h={4} />
            </VStack>
          </ScrollView>

          {/* Enhanced Input Area */}
          <Box 
            bg={colors.card + 'CC'} 
            px={4} 
            py={4} 
            shadow={5} 
            borderTopWidth={1.5} 
            borderTopColor={colors.border + '40'}
          >
            <HStack space={3} alignItems="center">
              <Input
                flex={1}
                value={inputText}
                onChangeText={setInputText}
                placeholder="Message Lily..."
                placeholderTextColor={colors.mutedForeground}
                fontSize="md"
                bg={colors.background}
                borderWidth={1.5}
                borderColor={colors.border}
                rounded="2xl"
                px={5}
                py={3.5}
                fontWeight="500"
                style={{ fontFamily: fonts.body }}
                _focus={{
                  borderColor: colors.primary,
                  bg: colors.background,
                  borderWidth: 2,
                }}
                onSubmitEditing={() => sendMessage(inputText)}
                returnKeyType="send"
              />
              <Pressable
                onPress={() => sendMessage(inputText)}
                disabled={!inputText.trim() || isTyping}
              >
                {({ isPressed }) => (
                  <Box
                    w={14}
                    h={14}
                    rounded="2xl"
                    bg={inputText.trim() && !isTyping ? colors.primary : colors.border + '60'}
                    justifyContent="center"
                    alignItems="center"
                    shadow={inputText.trim() && !isTyping ? 4 : 0}
                    style={{
                      transform: [{ scale: isPressed ? 0.92 : 1 }]
                    }}
                  >
                    {isTyping ? (
                      <Spinner color={colors.mutedForeground} size="sm" />
                    ) : (
                      <MaterialCommunityIcons
                        name="send"
                        size={22}
                        color={inputText.trim() ? colors.card : colors.mutedForeground}
                      />
                    )}
                  </Box>
                )}
              </Pressable>
            </HStack>

            {/* Helpful tip */}
            <Text 
              fontSize="2xs" 
              color={colors.mutedForeground} 
              mt={3} 
              textAlign="center"
              fontWeight="500"
              style={{ fontFamily: fonts.body }}
            >
              💡 Ask me about your patterns, cycle phase, or perimenopause questions
            </Text>
          </Box>
        </VStack>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
