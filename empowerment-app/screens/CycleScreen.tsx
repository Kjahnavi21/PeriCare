/**
 * Cycle Tracker Screen - Personalized cycle calendar
 * Based on CycleTracker_Personalized design with phase colors and insights
 */
import React, { useState, useEffect } from 'react';
import {
  Box,
  VStack,
  Text,
  HStack,
  ScrollView,
  Button,
  Center,
  Pressable,
  Spinner,
} from 'native-base';
import { useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useAuthFetch } from '../hooks/useAuthFetch';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { BotanicalBackground } from '../components/BotanicalBackground';
import { LargeFlowerDecoration } from '../components/LargeFlowerDecoration';
import * as Haptics from 'expo-haptics';

// Phase colors - STRICT PALETTE: ONLY peach, pink, very light pastel orange
const phaseColors: Record<string, string> = {
  period: colors.pink,           // Pink for period
  follicular: colors.peach,      // Peach for follicular
  ovulation: colors.orangePastel, // Very light pastel orange for ovulation
  luteal: colors.pinkLight,      // Light pink for luteal
};

const phaseNames: Record<string, string> = {
  period: 'Menstrual Phase',
  follicular: 'Follicular Phase',
  ovulation: 'Ovulation Phase',
  luteal: 'Luteal Phase',
};

const phaseEmojis: Record<string, string> = {
  period: '🩸',
  follicular: '🌱',
  ovulation: '✨',
  luteal: '🌙',
};

const phaseDescriptions: Record<string, string> = {
  period: 'Your body is releasing and renewing. Honor this time of rest.',
  follicular: 'Energy is building. A great time for new beginnings.',
  ovulation: 'You may feel most energetic and confident now.',
  luteal: 'Energy naturally declines. Focus on completion and self-care.',
};

const hormoneInfo: Record<string, string> = {
  period: 'Estrogen and progesterone are at their lowest. This is a time of natural introspection.',
  follicular: 'Estrogen is rising. You may feel more energetic and social.',
  ovulation: 'Estrogen peaks and testosterone rises. This is typically your highest energy time.',
  luteal: 'Progesterone rises after ovulation. Energy may start to decline gradually.',
};

const nutritionTips: Record<string, string[]> = {
  period: ['Iron-rich foods like leafy greens', 'Warm, comforting meals', 'Stay hydrated'],
  follicular: ['Fresh vegetables and fermented foods', 'Lean proteins', 'Healthy fats like avocado'],
  ovulation: ['Fiber-rich foods', 'Plenty of vegetables', 'Stay well-hydrated'],
  luteal: ['Complex carbohydrates', 'Magnesium-rich foods', 'Reduce caffeine and sugar'],
};

const movementTips: Record<string, string[]> = {
  period: ['Gentle walks', 'Restorative yoga', 'Light stretching'],
  follicular: ['Cardio activities', 'Strength training', 'High-energy workouts'],
  ovulation: ['High-intensity interval training', 'Dance or group fitness', 'Outdoor activities'],
  luteal: ['Moderate cardio', 'Pilates or yoga', 'Swimming'],
};

interface PhaseInfo {
  phase: string;
  day: number;
}

interface PersonalizedData {
  phase: string;
  avgEnergy: string;
  avgMovement: string;
  avgNutrition: string;
  mostCommonMood: string;
  daysLogged: number;
  hasData: boolean;
}

interface DayInfo {
  phaseName: string;
  phase: string;
  day: number;
  hormones: string;
  energy: string;
  movementInfo?: string;
  nutritionInfo?: string;
  moodInfo?: string;
  nutrition: string[];
  movement: string[];
  hasPersonalizedData: boolean;
}

const TWO_COLUMN_BREAKPOINT = 600;
const TIPS_GRID_BREAKPOINT = 400;

export default function CycleScreen() {
  const { width } = useWindowDimensions();
  const isTwoColumn = width >= TWO_COLUMN_BREAKPOINT;
  const tipBoxWidth = width >= TIPS_GRID_BREAKPOINT ? '50%' : '100%';
  const { authFetch } = useAuthFetch();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [cycleData, setCycleData] = useState<any>(null);
  const [selectedDay, setSelectedDay] = useState<Date>(new Date());
  const [loading, setLoading] = useState(true);
  const [dailyLogs, setDailyLogs] = useState<any[]>([]);
  const [personalizedData, setPersonalizedData] = useState<PersonalizedData | null>(null);

  useEffect(() => {
    fetchCycleData();
    fetchDailyLogs();
  }, []);

  useEffect(() => {
    if (dailyLogs.length > 0 && cycleData) {
      calculatePersonalizedData();
    } else {
      setPersonalizedData(null);
    }
  }, [selectedDay, dailyLogs, cycleData]);

  const fetchCycleData = async () => {
    try {
      setLoading(true);
      const res = await authFetch('/api/cycle/current');
      const json = await res.json();
      if (json.success && json.data) {
        setCycleData(json.data);
      }
    } catch (error) {
      console.error('Error fetching cycle data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDailyLogs = async () => {
    try {
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 60);

      const res = await authFetch(
        `/api/logs/daily?startDate=${startDate.toISOString()}&endDate=${endDate.toISOString()}`
      );
      const json = await res.json();
      if (json.success) {
        setDailyLogs(json.data || []);
      }
    } catch (error) {
      console.error('Error fetching daily logs:', error);
    }
  };

  const logPeriodStart = async () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const res = await authFetch('/api/cycle/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ periodStartDate: new Date().toISOString(), notes: '' }),
      });
      const json = await res.json();
      if (json.success) {
        fetchCycleData();
      }
    } catch (error) {
      console.error('Error logging period:', error);
    }
  };

  const getPhaseForDate = (date: Date): PhaseInfo | null => {
    if (!cycleData?.periodStartDate) return null;

    const periodStart = new Date(cycleData.periodStartDate);
    periodStart.setHours(0, 0, 0, 0);

    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);

    const daysSincePeriod = Math.floor(
      (targetDate.getTime() - periodStart.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (daysSincePeriod < 0) return null;

    if (daysSincePeriod <= 7) {
      return { phase: 'period', day: daysSincePeriod + 1 };
    } else if (daysSincePeriod <= 14) {
      return { phase: 'follicular', day: daysSincePeriod - 7 };
    } else if (daysSincePeriod <= 17) {
      return { phase: 'ovulation', day: daysSincePeriod - 14 };
    } else {
      return { phase: 'luteal', day: daysSincePeriod - 17 };
    }
  };

  const calculatePersonalizedData = () => {
    const phaseInfo = getPhaseForDate(selectedDay);
    if (!phaseInfo || dailyLogs.length === 0) {
      setPersonalizedData(null);
      return;
    }

    const { phase } = phaseInfo;

    const logsInPhase = dailyLogs.filter((log) => {
      const logPhase = getPhaseForDate(new Date(log.date));
      return logPhase && logPhase.phase === phase;
    });

    if (logsInPhase.length === 0) {
      setPersonalizedData(null);
      return;
    }

    const avgEnergy = (
      logsInPhase.reduce((sum, log) => sum + log.energy, 0) / logsInPhase.length
    ).toFixed(1);
    const avgMovement = (
      logsInPhase.reduce((sum, log) => sum + log.movement, 0) / logsInPhase.length
    ).toFixed(0);
    const avgNutrition = (
      logsInPhase.reduce((sum, log) => sum + log.nutrition, 0) / logsInPhase.length
    ).toFixed(0);

    const moodCounts: Record<string, number> = {};
    logsInPhase.forEach((log) => {
      moodCounts[log.mood] = (moodCounts[log.mood] || 0) + 1;
    });
    const mostCommonMood =
      Object.keys(moodCounts).reduce((a, b) =>
        moodCounts[a] > moodCounts[b] ? a : b
      ) || 'okay';

    setPersonalizedData({
      phase,
      avgEnergy,
      avgMovement,
      avgNutrition,
      mostCommonMood,
      daysLogged: logsInPhase.length,
      hasData: true,
    });
  };

  const getDayInfo = (): DayInfo | null => {
    const phaseInfo = getPhaseForDate(selectedDay);
    if (!phaseInfo) return null;

    const { phase, day } = phaseInfo;

    let energyInfo: string;
    if (personalizedData?.hasData) {
      const energyLevel = parseFloat(personalizedData.avgEnergy);
      let energyDescription = '';
      if (energyLevel >= 4) {
        energyDescription =
          'Your energy tends to be high during this phase. Great time for challenging activities!';
      } else if (energyLevel >= 3) {
        energyDescription =
          'Your energy is moderate during this phase. Balance activity with rest.';
      } else {
        energyDescription =
          'Your energy tends to be lower during this phase. Listen to your body and rest when needed.';
      }
      energyInfo = `Based on your logs, your energy averages ${personalizedData.avgEnergy}/5 in ${phaseNames[phase].toLowerCase()}. ${energyDescription}`;
    } else {
      const genericEnergy: Record<string, string> = {
        period: 'Lower energy is normal. Listen to your body.',
        follicular: 'Energy levels are rising. Great time for new activities.',
        ovulation: 'Peak energy! Take advantage of this high-energy window.',
        luteal: 'Energy gradually decreases. Focus on completion and rest.',
      };
      energyInfo = genericEnergy[phase];
    }

    let movementInfo: string | undefined;
    let nutritionInfo: string | undefined;
    let moodInfo: string | undefined;

    if (personalizedData?.hasData) {
      movementInfo = `You typically achieve ${personalizedData.avgMovement}% of your movement goals during ${phaseNames[phase].toLowerCase()}.`;
      nutritionInfo = `You typically meet ${personalizedData.avgNutrition}% of your nutrition goals during ${phaseNames[phase].toLowerCase()}.`;
      const moodEmoji: Record<string, string> = {
        great: '😊',
        good: '🙂',
        okay: '😐',
        low: '😔',
        struggling: '😞',
      };
      moodInfo = `Your most common mood during ${phaseNames[phase].toLowerCase()} is "${personalizedData.mostCommonMood}" ${moodEmoji[personalizedData.mostCommonMood] || '😐'}. This is based on ${personalizedData.daysLogged} days of data.`;
    }

    return {
      phaseName: phaseNames[phase],
      phase: phase,
      day,
      hormones: hormoneInfo[phase],
      energy: energyInfo,
      movementInfo,
      nutritionInfo,
      moodInfo,
      nutrition: nutritionTips[phase],
      movement: movementTips[phase],
      hasPersonalizedData: !!personalizedData?.hasData,
    };
  };

  const getCalendarDays = (): ({ date: Date; day: number; phase: string | null; phaseDay: number | null } | null)[] => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    const days: ({ date: Date; day: number; phase: string | null; phaseDay: number | null } | null)[] = [];
    const startPadding = firstDay.getDay();

    for (let i = 0; i < startPadding; i++) {
      days.push(null);
    }

    for (let d = 1; d <= lastDay.getDate(); d++) {
      const date = new Date(year, month, d);
      const phaseInfo = getPhaseForDate(date);
      days.push({
        date,
        day: d,
        phase: phaseInfo?.phase || null,
        phaseDay: phaseInfo?.day || null,
      });
    }

    return days;
  };

  const changeMonth = (direction: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const newDate = new Date(currentDate);
    newDate.setMonth(currentDate.getMonth() + direction);
    setCurrentDate(newDate);
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  const calendarDays = getCalendarDays();
  const dayInfo = getDayInfo();
  const todayPhase = cycleData ? getPhaseForDate(new Date()) : null;

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <Center flex={1}>
          <Spinner size="lg" color={colors.primary} />
          <Text mt={3} color={colors.mutedForeground} style={{ fontFamily: fonts.body }}>
            Loading...
          </Text>
        </Center>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Maximalist Botanical Background - More Presentable */}
      <BotanicalBackground variant="cycle" opacity={0.15} />
      <LargeFlowerDecoration type="lily" size={420} position="top-right" opacity={0.18} />
      <LargeFlowerDecoration type="lotus" size={380} position="bottom-left" opacity={0.15} />
      <LargeFlowerDecoration type="pansy" size={350} position="top-left" opacity={0.12} />
      
      <ScrollView style={{ zIndex: 1 }}>
        <VStack px={6} py={6} pb={10}>
          {/* Header - Bigger with more opaque background */}
          <Box
            bg={colors.softParchment + 'F0'}
            rounded="2xl"
            p={5}
            mb={6}
            shadow={4}
            borderWidth={1}
            borderColor={colors.deepForest + '20'}
          >
            <HStack alignItems="center" space={4}>
              <Box
                w={16}
                h={16}
                bg={colors.mutedSage + '50'}
                rounded="full"
                justifyContent="center"
                alignItems="center"
              >
                <Text fontSize="3xl">🌱</Text>
              </Box>
              <VStack flex={1}>
                <Text fontSize="4xl" fontWeight="700" color={colors.deepForest} style={{ fontFamily: fonts.heading }}>
                  Cycle Tracker
                </Text>
                <Text fontSize="lg" color={colors.eveningPlum} style={{ fontFamily: fonts.body }}>
                  Understanding your rhythm
                </Text>
              </VStack>
            </HStack>
          </Box>

          {/* Today's Phase Card */}
          {cycleData && todayPhase && (
            <Box
              bg={colors.card + 'CC'}
              borderWidth={2}
              borderColor={phaseColors[todayPhase.phase]}
              rounded="3xl"
              p={8}
              mb={6}
              flexDirection="row"
              justifyContent="space-between"
              alignItems="center"
            >
              <VStack flex={1} mr={4}>
                <Text fontSize="sm" color={colors.mutedForeground} mb={2} style={{ fontFamily: fonts.body }}>
                  Today - Day {todayPhase.day}
                </Text>
                <Text fontSize="xl" fontWeight="400" color={colors.foreground} mb={3} style={{ fontFamily: fonts.heading }}>
                  {phaseNames[todayPhase.phase]}
                </Text>
                <Text fontSize="sm" color={colors.mutedForeground} lineHeight={22} style={{ fontFamily: fonts.body }}>
                  {phaseDescriptions[todayPhase.phase]}
                </Text>
              </VStack>
              <Box
                w={20}
                h={20}
                rounded="full"
                bg={phaseColors[todayPhase.phase]}
                justifyContent="center"
                alignItems="center"
              >
                <Text fontSize="2xl" fontWeight="300" color={colors.primaryForeground} style={{ fontFamily: fonts.body }}>
                  {todayPhase.day}
                </Text>
              </Box>
            </Box>
          )}

          {/* Log Period Button */}
          <Box w="100%" maxW={600} alignSelf="center" mb={8} style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 }}>
            {/* Glass Effect Button */}
            <Box
              w="100%"
              bg={colors.pink + '40'}
              borderWidth={1.5}
              borderColor={colors.pink + '60'}
              rounded="full"
              py={4}
              px={6}
              style={{
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 8,
                elevation: 3,
              }}
            >
              <Pressable onPress={logPeriodStart} _pressed={{ opacity: 0.8 }}>
                <Text fontSize="md" fontWeight="600" color={colors.foreground} textAlign="center" style={{ fontFamily: fonts.bodySemiBold }}>
                  Log Period
                </Text>
              </Pressable>
            </Box>
          </Box>

          {/* Two Column Layout: Calendar Left, Tips Right */}
          <Box flexDirection={isTwoColumn ? 'row' : 'column'} flex={1} flexWrap="wrap">
            {/* Calendar Column */}
            <Box flex={isTwoColumn ? 1 : undefined} minW={isTwoColumn ? 0 : undefined} mb={isTwoColumn ? 0 : 6} mr={isTwoColumn ? 3 : 0}>
          <Box bg={colors.card + 'CC'} rounded="3xl" p={6}>
            <HStack justifyContent="space-between" alignItems="center" mb={6}>
              <Pressable onPress={() => changeMonth(-1)} p={2}>
                <Text fontSize="3xl" color={colors.mutedForeground}>‹</Text>
              </Pressable>
              <Text fontSize="xl" fontWeight="400" color={colors.foreground} style={{ fontFamily: fonts.heading }}>
                {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
              </Text>
              <Pressable onPress={() => changeMonth(1)} p={2}>
                <Text fontSize="3xl" color={colors.mutedForeground}>›</Text>
              </Pressable>
            </HStack>

            <HStack mb={2} justifyContent="space-between">
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                <Box key={i} flex={1} alignItems="center" py={2}>
                  <Text fontSize="sm" color={colors.mutedForeground} fontWeight="500" style={{ fontFamily: fonts.body }}>
                    {d}
                  </Text>
                </Box>
              ))}
            </HStack>

            <VStack space={2}>
              {Array.from({ length: Math.ceil(calendarDays.length / 7) }).map((_, weekIndex) => (
                <HStack key={weekIndex} space={2}>
                  {calendarDays.slice(weekIndex * 7, (weekIndex + 1) * 7).map((dayData, dayIndex) => {
                    if (!dayData) {
                      return <Box key={`empty-${weekIndex}-${dayIndex}`} flex={1} minH={10} />;
                    }

                    const isToday =
                      dayData.date.toDateString() === new Date().toDateString();
                    const isSelected =
                      dayData.date.toDateString() === selectedDay.toDateString();

                    return (
                      <Pressable
                        key={`${weekIndex}-${dayIndex}`}
                        flex={1}
                        minH={10}
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          setSelectedDay(dayData.date);
                        }}
                      >
                        {/* Glass Effect Day Cell */}
                        <Box
                          flex={1}
                          rounded="2xl"
                          bg={dayData.phase ? phaseColors[dayData.phase] + '50' : colors.border + '60'}
                          justifyContent="center"
                          alignItems="center"
                          borderWidth={isToday ? 2 : isSelected ? 2.5 : 1.5}
                          borderColor={dayData.phase ? phaseColors[dayData.phase] + '80' : colors.border + '80'}
                          style={{
                            shadowColor: '#000',
                            shadowOffset: { width: 0, height: 1 },
                            shadowOpacity: 0.05,
                            shadowRadius: 4,
                            elevation: 1,
                          }}
                        >
                          <Text
                            fontSize="sm"
                            fontWeight="500"
                            color={colors.foreground}
                            style={{ fontFamily: fonts.body }}
                          >
                            {dayData.day}
                          </Text>
                        </Box>
                      </Pressable>
                    );
                  })}
                </HStack>
              ))}
            </VStack>

            {/* Phase Legend */}
            <HStack
              mt={6}
              pt={6}
              borderTopWidth={1}
              borderTopColor={colors.border}
              justifyContent="center"
              flexWrap="wrap"
              space={6}
            >
              {(['period', 'follicular', 'ovulation', 'luteal'] as const).map((phase) => (
                <HStack key={phase} alignItems="center" space={2}>
                  <Box
                    w={4}
                    h={4}
                    rounded="md"
                    bg={phaseColors[phase]}
                  />
                  <Text fontSize="sm" color={colors.mutedForeground} style={{ fontFamily: fonts.body }}>
                    {phase === 'period' ? 'Menstrual' : phase.charAt(0).toUpperCase() + phase.slice(1)}
                  </Text>
                </HStack>
              ))}
            </HStack>
          </Box>
            </Box>

            {/* Tips Column - NEW MODAL-STYLE FORMAT */}
            <Box flex={isTwoColumn ? 1 : undefined} minW={isTwoColumn ? 0 : undefined}>
          {/* Selected Day Info */}
          {dayInfo && (
            <Box bg={colors.card + 'CC'} rounded="3xl" p={6}>
              {/* Header Section */}
              <VStack space={1} mb={6}>
                <Text fontSize="lg" fontWeight="700" color={colors.foreground} style={{ fontFamily: fonts.heading }}>
                  {selectedDay.toLocaleDateString('en-US', {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                  })}
                </Text>
                <HStack alignItems="center" space={2}>
                  <Text fontSize="xl">{phaseEmojis[dayInfo.phase]}</Text>
                  <Text fontSize="sm" color={colors.mutedForeground} style={{ fontFamily: fonts.body }}>
                    {dayInfo.phaseName} • Day {dayInfo.day}
                  </Text>
                </HStack>
              </VStack>

              {/* Modal-Style Cards */}
              <VStack space={4}>
                {/* Hormones Card */}
                <Box bg={colors.border + '50'} p={4} rounded="xl">
                  <HStack alignItems="center" space={2} mb={2}>
                    <MaterialCommunityIcons name="chart-line" size={20} color={colors.mutedSage} />
                    <Text fontSize="sm" fontWeight="700" color={colors.foreground} style={{ fontFamily: fonts.body }}>
                      Your Hormones
                    </Text>
                  </HStack>
                  <Text fontSize="sm" color={colors.mutedForeground} lineHeight={20} style={{ fontFamily: fonts.body }}>
                    {dayInfo.hormones}
                  </Text>
                </Box>

                {/* Energy Card */}
                <Box bg={colors.sunKissedOchre + '30'} p={4} rounded="xl">
                  <HStack alignItems="center" space={2} mb={2}>
                    <MaterialCommunityIcons name="lightning-bolt" size={20} color={colors.sunKissedOchre} />
                    <Text fontSize="sm" fontWeight="700" color={colors.foreground} style={{ fontFamily: fonts.body }}>
                      Energy Levels
                    </Text>
                  </HStack>
                  <Text fontSize="sm" color={colors.mutedForeground} lineHeight={20} style={{ fontFamily: fonts.body }}>
                    {dayInfo.energy}
                  </Text>
                </Box>

                {/* Nutrition Card */}
                <Box bg={colors.mutedSage + '30'} p={4} rounded="xl">
                  <HStack alignItems="center" space={2} mb={2}>
                    <MaterialCommunityIcons name="food" size={20} color={colors.mutedSage} />
                    <Text fontSize="sm" fontWeight="700" color={colors.foreground} style={{ fontFamily: fonts.body }}>
                      Nutrition Tips
                    </Text>
                  </HStack>
                  <VStack space={1}>
                    {dayInfo.nutrition.map((tip, i) => (
                      <Text key={i} fontSize="sm" color={colors.mutedForeground} lineHeight={20} style={{ fontFamily: fonts.body }}>
                        • {tip}
                      </Text>
                    ))}
                  </VStack>
                </Box>

                {/* Movement Card */}
                <Box bg={colors.dustyRose + '30'} p={4} rounded="xl">
                  <HStack alignItems="center" space={2} mb={2}>
                    <MaterialCommunityIcons name="run" size={20} color={colors.dustyRose} />
                    <Text fontSize="sm" fontWeight="700" color={colors.foreground} style={{ fontFamily: fonts.body }}>
                      Movement Suggestions
                    </Text>
                  </HStack>
                  <VStack space={1}>
                    {dayInfo.movement.map((tip, i) => (
                      <Text key={i} fontSize="sm" color={colors.mutedForeground} lineHeight={20} style={{ fontFamily: fonts.body }}>
                        • {tip}
                      </Text>
                    ))}
                  </VStack>
                </Box>
              </VStack>
            </Box>
          )}
            </Box>
          </Box>
        </VStack>
      </ScrollView>
    </SafeAreaView>
  );
}
