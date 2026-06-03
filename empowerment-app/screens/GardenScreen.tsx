import React, { useState, useEffect } from 'react';
import {
  Box,
  VStack,
  Text,
  HStack,
  Pressable,
  ScrollView,
  Center,
} from 'native-base';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuthFetch } from '../hooks/useAuthFetch';
import Svg, { Path, Circle, Rect, G } from 'react-native-svg';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { PlantVisualization } from '../components/PlantVisualization';
import * as Haptics from 'expo-haptics';
import { Animated } from 'react-native';

interface GardenScreenProps {
  onBack?: () => void;
}

// Garden Background with fence, vines, and fairy lights - Updated with theme colors
const GardenBackground = () => {
  return (
    <Box position="absolute" top={0} left={0} right={0} bottom={0} zIndex={0}>
      <Svg width="100%" height="100%" viewBox="0 0 400 600">
        {/* Sky gradient */}
        <Rect x="0" y="0" width="400" height="300" fill={colors.cream} />
        
        {/* Wooden fence */}
        <Path
          d="M0 200 L400 200 L400 250 L0 250 Z"
          fill={colors.terracotta}
          opacity={0.3}
        />
        
        {/* Fence posts */}
        {[50, 150, 250, 350].map((x) => (
          <Path
            key={x}
            d={`M${x} 200 L${x + 5} 200 L${x + 5} 250 L${x} 250 Z`}
            fill={colors.sage}
            opacity={0.4}
          />
        ))}
        
        {/* Climbing vines */}
        <Path
          d="M50 200 Q60 180 70 200 Q80 180 90 200"
          stroke={colors.sage}
          strokeWidth="3"
          fill="none"
          opacity={0.6}
        />
        
        {/* Fairy lights (dots) */}
        {[30, 80, 130, 180, 230, 280, 330, 380].map((x, i) => (
          <Circle
            key={i}
            cx={x}
            cy={190}
            r={3}
            fill={colors.sunflower}
            opacity={0.8}
          />
        ))}
        
        {/* Stone pathway */}
        <Path
          d="M150 250 Q200 300 200 400 Q200 500 200 600"
          stroke={colors.border}
          strokeWidth="40"
          fill="none"
          opacity={0.5}
        />
        
        {/* Ground */}
        <Rect x="0" y="400" width="400" height="200" fill={colors.cream} />
      </Svg>
    </Box>
  );
};

export default function GardenScreen({ onBack }: GardenScreenProps) {
  const { authFetch } = useAuthFetch();
  const [plantScore, setPlantScore] = useState<number>(0);
  const [plantHistory, setPlantHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadGardenData();
  }, []);

  const loadGardenData = async () => {
    try {
      const res = await authFetch('/api/plant/status');
      if (res.ok) {
        const json = await res.json();
        setPlantScore(json?.data?.plantGrowthScore ?? 0);
        setPlantHistory(json?.data?.plantHistory || []);
      }
    } catch (_) {}
    setLoading(false);
  };

  const getPlantStage = (score: number): 'seed' | 'sprout' | 'growing' | 'mature' | 'bloom' => {
    if (score < 15) return 'seed';
    if (score < 40) return 'sprout';
    if (score < 65) return 'growing';
    if (score < 85) return 'mature';
    return 'bloom';
  };

  const getPlantLabel = (stage: 'seed' | 'sprout' | 'growing' | 'mature' | 'bloom') => {
    switch (stage) {
      case 'bloom': return { label: 'Thriving', desc: 'Full garden with fruits' };
      case 'mature': return { label: 'Blooming', desc: 'Beautiful flowers opening' };
      case 'growing': return { label: 'Budding', desc: 'Flowers beginning to bloom' };
      case 'sprout': return { label: 'Growing', desc: 'Finding your rhythm' };
      default: return { label: 'Seedling', desc: 'Just starting your journey' };
    }
  };

  const plantStage = getPlantStage(plantScore);
  const plantInfo = getPlantLabel(plantStage);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <Box position="relative" flex={1}>
        <GardenBackground />
        
        <ScrollView showsVerticalScrollIndicator={false} zIndex={1}>
          <VStack space={6} px={6} py={8}>
            {/* Header */}
            <HStack alignItems="center" justifyContent="space-between">
              <Pressable 
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  onBack?.();
                }}
              >
                <HStack space={2} alignItems="center">
                  <MaterialCommunityIcons name="arrow-left" size={24} color={colors.foreground} />
                  <Text 
                    fontSize="md" 
                    fontWeight="700" 
                    color={colors.foreground}
                    style={{ fontFamily: fonts.bodySemiBold }}
                  >
                    Back
                  </Text>
                </HStack>
              </Pressable>
              <Text 
                fontSize="xl" 
                fontWeight="800" 
                color={colors.foreground}
                style={{ fontFamily: fonts.heading }}
              >
                🌿 Your Garden
              </Text>
              <Box w={20} />
            </HStack>

            {/* Current Plant Display */}
            <Box 
              bg={colors.card + 'E0'} 
              p={8} 
              rounded="3xl" 
              shadow={3} 
              borderWidth={2} 
              borderColor={colors.primary}
            >
              <VStack space={6} alignItems="center">
                <Box
                  w={200}
                  h={200}
                  bg={colors.creamLight}
                  borderRadius={100}
                  justifyContent="center"
                  alignItems="center"
                  shadow={2}
                  borderWidth={2}
                  borderColor={colors.sage}
                  overflow="hidden"
                >
                  <PlantVisualization growthStage={plantStage} size={180} />
                </Box>
                
                <VStack space={2} alignItems="center">
                  <Text 
                    fontSize="3xl" 
                    fontWeight="800" 
                    color={colors.foreground}
                    style={{ fontFamily: fonts.heading }}
                  >
                    {plantInfo.label}
                  </Text>
                  <Text 
                    fontSize="sm" 
                    color={colors.mutedForeground} 
                    textAlign="center"
                    style={{ fontFamily: fonts.body }}
                  >
                    {plantInfo.desc}
                  </Text>
                  <Box 
                    bg={colors.primary + '40'} 
                    px={6} 
                    py={3} 
                    rounded="full" 
                    mt={2}
                    shadow={1}
                    borderWidth={1}
                    borderColor={colors.sage}
                  >
                    <Text 
                      fontSize="lg" 
                      fontWeight="800" 
                      color={colors.foreground}
                      style={{ fontFamily: fonts.bodySemiBold }}
                    >
                      {plantScore}% Bloom
                    </Text>
                  </Box>
                </VStack>

                {/* Progress Bar */}
                <Box w="100%" mt={4}>
                  <Box h={4} bg={colors.border} rounded="full" overflow="hidden">
                    <Box h="100%" bg={colors.primary} rounded="full" w={`${plantScore}%`} />
                  </Box>
                  <Text fontSize="xs" color={colors.mutedForeground} mt={2} textAlign="center">
                    Keep logging to help your plant grow!
                  </Text>
                </Box>
              </VStack>
            </Box>

            {/* Plant Timeline/Archive */}
            {plantHistory.length > 0 && (
              <VStack space={4}>
                <Text fontSize="lg" fontWeight="800" color={colors.foreground}>
                  📸 Plant Timeline
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <HStack space={4}>
                    {plantHistory.map((entry, index) => {
                      const entryScore = entry.score || entry.plantGrowthScore || 0;
                      const stage = getPlantStage(entryScore);
                      const stageInfo = getPlantLabel(stage);
                      return (
                        <Box
                          key={index}
                          bg={colors.card}
                          p={4}
                          rounded="2xl"
                          shadow={1}
                          borderWidth={1}
                          borderColor={colors.border}
                          minW={140}
                        >
                          <VStack space={2} alignItems="center">
                            <Box
                              w={60}
                              h={60}
                              bg={colors.creamLight}
                              borderRadius={30}
                              justifyContent="center"
                              alignItems="center"
                              borderWidth={1}
                              borderColor={colors.sage}
                            >
                              <PlantVisualization growthStage={stage} size={50} />
                            </Box>
                            <Text 
                              fontSize="xs" 
                              fontWeight="700" 
                              color={colors.foreground}
                              style={{ fontFamily: fonts.bodySemiBold }}
                            >
                              {entry.month || 'Unknown'}
                            </Text>
                            <Text 
                              fontSize="xs" 
                              color={colors.mutedForeground}
                              style={{ fontFamily: fonts.body }}
                            >
                              {stageInfo.label}
                            </Text>
                          </VStack>
                        </Box>
                      );
                    })}
                  </HStack>
                </ScrollView>
              </VStack>
            )}

            {/* Garden Tips */}
            <Box bg={colors.chart2 + '30'} p={5} rounded="2xl" borderWidth={1} borderColor={colors.chart2}>
              <VStack space={2}>
                <HStack space={2} alignItems="center">
                  <Text fontSize="xl">💡</Text>
                  <Text 
                    fontSize="md" 
                    fontWeight="700" 
                    color={colors.foreground}
                    style={{ fontFamily: fonts.bodySemiBold }}
                  >
                    Garden Tips
                  </Text>
                </HStack>
                <Text 
                  fontSize="sm" 
                  color={colors.mutedForeground} 
                  mt={2}
                  style={{ fontFamily: fonts.body }}
                >
                  • Log daily to help your plant grow consistently
                </Text>
                <Text 
                  fontSize="sm" 
                  color={colors.mutedForeground}
                  style={{ fontFamily: fonts.body }}
                >
                  • Movement and nutrition boost growth
                </Text>
                <Text 
                  fontSize="sm" 
                  color={colors.mutedForeground}
                  style={{ fontFamily: fonts.body }}
                >
                  • Your plant reflects your journey, not perfection
                </Text>
              </VStack>
            </Box>

            <Box h={20} />
          </VStack>
        </ScrollView>
      </Box>
    </SafeAreaView>
  );
}
