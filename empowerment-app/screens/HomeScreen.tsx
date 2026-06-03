/**
 * PeriCare Home Screen - Redesigned with vertical navigation
 * Left: Christmas Tree display with month selector | Right: Step-by-step daily check-in
 */
import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  VStack,
  Text,
  HStack,
  Pressable,
  ScrollView,
  Button,
  Center,
  Spinner,
  Slider,
} from 'native-base';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuthFetch } from '../hooks/useAuthFetch';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { ChristmasTree } from '../components/ChristmasTree';
import MainLayout from '../components/MainLayout';
import { BotanicalBackground } from '../components/BotanicalBackground';
import { LargeFlowerDecoration } from '../components/LargeFlowerDecoration';
import * as Haptics from 'expo-haptics';

type MoodType = 'happy' | 'calm' | 'okay' | 'low' | 'frustrated' | 'tired';
type CheckInStep = 'start' | 'mood' | 'movement' | 'nutrition' | 'sleep' | 'symptoms' | 'complete';

const MOOD_OPTIONS: { value: MoodType; label: string; icon: string }[] = [
  { value: 'happy', label: 'Happy', icon: 'emoticon-happy' },
  { value: 'calm', label: 'Calm', icon: 'emoticon-cool' },
  { value: 'okay', label: 'Okay', icon: 'emoticon-neutral' },
  { value: 'low', label: 'Low', icon: 'emoticon-sad' },
  { value: 'frustrated', label: 'Frustrated', icon: 'emoticon-angry' },
  { value: 'tired', label: 'Tired', icon: 'emoticon-tired' },
];

const SYMPTOM_OPTIONS = [
  { name: 'hotFlashes', label: 'Hot Flashes', icon: 'thermometer' },
  { name: 'nightSweats', label: 'Night Sweats', icon: 'water' },
  { name: 'brainFog', label: 'Brain Fog', icon: 'weather-fog' },
  { name: 'moodSwings', label: 'Mood Swings', icon: 'emoticon-excited' },
  { name: 'jointPain', label: 'Joint Pain', icon: 'bone' },
  { name: 'headaches', label: 'Headaches', icon: 'head-lightbulb-outline' },
  { name: 'fatigue', label: 'Fatigue', icon: 'sleep' },
  { name: 'anxiety', label: 'Anxiety', icon: 'heart-pulse' },
  { name: 'irritability', label: 'Irritability', icon: 'emoticon-angry-outline' },
];

const STEPS: CheckInStep[] = ['start', 'mood', 'movement', 'nutrition', 'sleep', 'symptoms', 'complete'];

interface MonthData {
  month: Date;
  score: number;
  daysLogged: number;
  totalDays: number;
}

export default function HomeScreen() {
  const navigation = useNavigation<any>();
  const { authFetch } = useAuthFetch();
  const [loading, setLoading] = useState(true);
  const [todayLog, setTodayLog] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [monthsData, setMonthsData] = useState<MonthData[]>([]);
  const [selectedMonthIndex, setSelectedMonthIndex] = useState<number>(0); // 0 = current month
  const scrollViewRef = useRef<any>(null);

  // Check-in step state
  const [currentStep, setCurrentStep] = useState<CheckInStep>('start');

  // Form state
  const [mood, setMood] = useState<MoodType>('okay');
  const [movement, setMovement] = useState<number>(75);
  const [nutrition, setNutrition] = useState<number>(90);
  const [sleepHours, setSleepHours] = useState<number>(7);
  const [sleepQuality, setSleepQuality] = useState<number>(3);
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [affirmation, setAffirmation] = useState<string>('You are exactly where you need to be on your journey.');

  useEffect(() => {
    loadAllData();
    loadAffirmation();
    
    // Update affirmation every 5 minutes
    const affirmationInterval = setInterval(() => {
      loadAffirmation();
    }, 5 * 60 * 1000); // 5 minutes in milliseconds

    return () => clearInterval(affirmationInterval);
  }, []);

  const loadAllData = async () => {
    setLoading(true);
    await Promise.all([
      loadMonthsData(),
      loadTodayLog(),
    ]);
    setLoading(false);
  };

  const loadAffirmation = async () => {
    try {
      const res = await authFetch('/api/affirmations');
      if (res.ok) {
        const json = await res.json();
        if (json?.affirmation) {
          setAffirmation(json.affirmation);
        }
      }
    } catch (error) {
      console.error('Failed to load affirmation:', error);
    }
  };

  // Generate last 12 months and load their data
  const loadMonthsData = async () => {
    try {
      const today = new Date();
      const months: MonthData[] = [];
      
      // Generate last 12 months (including current month)
      for (let i = 0; i < 12; i++) {
        const monthDate = new Date(today.getFullYear(), today.getMonth() - i, 1);
        const firstDay = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
        const lastDay = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0);
        const totalDays = lastDay.getDate();
        
        // Get logs for this month
        const logsRes = await authFetch(
          `/api/logs/daily?startDate=${firstDay.toISOString()}&endDate=${lastDay.toISOString()}`
        );
        
        let daysLogged = 0;
        let score = 0;
        
        if (logsRes.ok) {
          const logsJson = await logsRes.json();
          daysLogged = logsJson?.count || 0;
          
          // Calculate score for this month (same logic as backend)
          if (daysLogged > 0) {
            const logs = logsJson?.data || [];
            const consistencyScore = (daysLogged / totalDays) * 100;
            
            let totalEnergy = 0, totalMovement = 0, totalNutrition = 0;
            logs.forEach((log: any) => {
              totalEnergy += (log.energy / 5) * 100;
              totalMovement += log.movement || 0;
              totalNutrition += log.nutrition || 0;
            });
            
            const avgEnergy = totalEnergy / daysLogged;
            const avgMovement = totalMovement / daysLogged;
            const avgNutrition = totalNutrition / daysLogged;
            const effortScore = (avgEnergy + avgMovement + avgNutrition) / 3;
            
            score = Math.round((consistencyScore * 0.6) + (effortScore * 0.4));
            score = Math.min(100, Math.max(0, score));
          }
        }
        
        months.push({
          month: monthDate,
          score,
          daysLogged,
          totalDays,
        });
      }
      
      setMonthsData(months);
      // Scroll to current month (rightmost) after data loads
      setTimeout(() => {
        if (scrollViewRef.current) {
          scrollViewRef.current.scrollToEnd({ animated: true });
        }
      }, 100);
    } catch (error) {
      console.error('Failed to load months data:', error);
      // Set empty data on error
      const today = new Date();
      const months: MonthData[] = [];
      for (let i = 0; i < 12; i++) {
        const monthDate = new Date(today.getFullYear(), today.getMonth() - i, 1);
        months.push({
          month: monthDate,
          score: 0,
          daysLogged: 0,
          totalDays: new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0).getDate(),
        });
      }
      setMonthsData(months);
    }
  };

  const loadTodayLog = async () => {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const res = await authFetch(`/api/logs/daily?startDate=${today.toISOString()}&endDate=${today.toISOString()}`);
      if (res.ok) {
        const json = await res.json();
        if (json?.data && json.data.length > 0) {
          const log = json.data[0];
          setTodayLog(log);
          setMood(log.mood === 'great' ? 'happy' : log.mood === 'good' ? 'calm' : log.mood || 'okay');
          setMovement(log.movement || 75);
          setNutrition(log.nutrition || 90);
          setSleepHours(log.sleepHours || 7);
          setSleepQuality(log.sleepQuality || 3);
          if (log.symptoms && Array.isArray(log.symptoms)) {
            setSelectedSymptoms(log.symptoms.map((s: any) => s.name || s));
          }
        } else {
          setTodayLog(null);
        }
      }
    } catch (error) {
      console.error('Failed to load today log:', error);
    }
  };

  const handleNext = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const currentIndex = STEPS.indexOf(currentStep);
    if (currentIndex < STEPS.length - 1) {
      setCurrentStep(STEPS[currentIndex + 1]);
    }
  };

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const currentIndex = STEPS.indexOf(currentStep);
    if (currentIndex > 0) {
      setCurrentStep(STEPS[currentIndex - 1]);
    }
  };

  const handleSymptomToggle = (symptomName: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedSymptoms(prev => 
      prev.includes(symptomName)
        ? prev.filter(s => s !== symptomName)
        : [...prev, symptomName]
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const backendMood = mood === 'happy' ? 'great' : 
                         mood === 'calm' ? 'good' : 
                         mood === 'frustrated' ? 'struggling' : mood;

      let energyScore = 3;
      if (mood === 'happy' || mood === 'calm') energyScore = 4;
      else if (mood === 'low' || mood === 'frustrated' || mood === 'tired') energyScore = 2;
      
      if (sleepHours >= 7) energyScore = Math.min(5, energyScore + 1);
      else if (sleepHours < 6) energyScore = Math.max(1, energyScore - 1);
      
      if (selectedSymptoms.length > 2) energyScore = Math.max(1, energyScore - 1);

      const response = await authFetch('/api/logs/daily', {
        method: 'POST',
        body: JSON.stringify({
          energy: energyScore,
          mood: backendMood,
          movement,
          nutrition,
          sleepHours,
          sleepQuality: sleepQuality,
          symptoms: selectedSymptoms.map(name => ({ name, severity: 1 })),
        }),
      });
      
      const data = await response.json();
      if (data.success) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setCurrentStep('complete');
        await loadAllData();
      }
    } catch (error) {
      console.error('Failed to save log:', error);
    }
    setSaving(false);
  };

  const formatMonth = (date: Date) => {
    return date.toLocaleString('default', { month: 'long', year: 'numeric' });
  };

  const formatMonthShort = (date: Date) => {
    return date.toLocaleString('default', { month: 'short' });
  };

  const selectedMonth = monthsData[selectedMonthIndex] || monthsData[0];
  const isCurrentMonth = selectedMonthIndex === 0;

  const renderCheckInStep = () => {
    const currentIndex = STEPS.indexOf(currentStep);
    const canGoBack = currentIndex > 0;
    const canGoNext = currentIndex < STEPS.length - 1 && currentStep !== 'complete';

    switch (currentStep) {
      case 'start':
        return (
          <VStack space={6} alignItems="center" flex={1} justifyContent="center">
            {/* How Are You Today Card - Enhanced Translucency with Subtle Graphics */}
            <Box
              bg={colors.card + 'B0'}
              borderWidth={1.5}
              borderColor={colors.pink + '30'}
              rounded="2xl"
              p={6}
              style={{
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.06,
                shadowRadius: 8,
                elevation: 2,
              }}
              position="relative"
              overflow="hidden"
            >
              {/* Subtle watercolor decoration */}
              <Box
                position="absolute"
                top={-20}
                right={-20}
                w={120}
                h={120}
                bg={colors.pinkPastel + '20'}
                rounded="full"
                opacity={0.3}
              />
              <Box
                position="absolute"
                bottom={-30}
                left={-30}
                w={100}
                h={100}
                bg={colors.peachPastel + '20'}
                rounded="full"
                opacity={0.25}
              />
              <VStack space={4} alignItems="center" zIndex={1}>
                <Box
                  w={16}
                  h={16}
                  bg={colors.pink + '15'}
                  rounded="full"
                  justifyContent="center"
                  alignItems="center"
                >
                  <MaterialCommunityIcons name="gesture" size={32} color={colors.pink + 'CC'} />
                </Box>
                <VStack space={2} alignItems="center">
                  <Text
                    fontSize="xl"
                    fontWeight="700"
                    color={colors.foreground}
                    style={{ fontFamily: fonts.heading }}
                  >
                    How are you today?
                  </Text>
                  <Text
                    fontSize="sm"
                    color={colors.mutedForeground}
                    textAlign="center"
                    style={{ fontFamily: fonts.body }}
                  >
                    Log your day to nurture your tree.
                  </Text>
                </VStack>
              </VStack>
            </Box>
            {/* Glass Effect Button */}
            <Box
              bg={colors.pink + '40'}
              borderWidth={1.5}
              borderColor={colors.pink + '60'}
              rounded="2xl"
              px={8}
              py={4}
              style={{
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 8,
                elevation: 3,
              }}
            >
              <Pressable onPress={handleNext} _pressed={{ opacity: 0.8 }}>
                <HStack alignItems="center" justifyContent="center" space={2}>
                  <MaterialCommunityIcons name="arrow-right" size={20} color={colors.foreground} />
                  <Text
                    fontSize="md"
                    fontWeight="600"
                    color={colors.foreground}
                    style={{ fontFamily: fonts.bodySemiBold }}
                  >
                    Start Check-In
                  </Text>
                </HStack>
              </Pressable>
            </Box>
          </VStack>
        );

      case 'mood':
        return (
          <VStack space={6} flex={1} justifyContent="center">
            <VStack space={2} alignItems="center">
              <MaterialCommunityIcons name="emoticon" size={48} color={colors.pink + 'CC'} />
              <Text fontSize="xl" fontWeight="700" color={colors.foreground} style={{ fontFamily: fonts.heading }}>
                How are you feeling?
              </Text>
            </VStack>
            <HStack space={3} flexWrap="wrap" justifyContent="center">
              {MOOD_OPTIONS.map((option) => (
                <Pressable
                  key={option.value}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setMood(option.value);
                  }}
                  _pressed={{ opacity: 0.7 }}
                >
                  <Box
                    px={5}
                    py={4}
                    rounded="xl"
                    bg={mood === option.value ? colors.pink + '25' : 'transparent'}
                    borderWidth={2}
                    borderColor={mood === option.value ? colors.pink + '50' : colors.border + '80'}
                    minW={100}
                  >
                    <VStack space={2} alignItems="center">
                      <MaterialCommunityIcons
                        name={option.icon as any}
                        size={32}
                        color={mood === option.value ? colors.foreground : colors.mutedForeground}
                      />
                      <Text
                        fontSize="sm"
                        fontWeight={mood === option.value ? '700' : '600'}
                        color={mood === option.value ? colors.foreground : colors.mutedForeground}
                        style={{ fontFamily: mood === option.value ? fonts.bodySemiBold : fonts.bodySemiBold }}
                      >
                        {option.label}
                      </Text>
                    </VStack>
                  </Box>
                </Pressable>
              ))}
            </HStack>
          </VStack>
        );

      case 'movement':
        return (
          <VStack space={6} flex={1}>
            <VStack space={2} alignItems="center">
              <MaterialCommunityIcons name="run" size={48} color={colors.accent} />
              <Text fontSize="xl" fontWeight="700" color={colors.foreground} style={{ fontFamily: fonts.heading }}>
                Movement
              </Text>
              <Text fontSize="sm" color={colors.mutedForeground} textAlign="center" style={{ fontFamily: fonts.body }}>
                How close were you to your movement goal today?
              </Text>
            </VStack>
            <VStack space={4} flex={1} justifyContent="center">
              <HStack justifyContent="space-between" alignItems="center">
                <Text fontSize="lg" fontWeight="700" color={colors.foreground} style={{ fontFamily: fonts.bodySemiBold }}>
                  Movement
                </Text>
                <Text fontSize="3xl" fontWeight="900" color={colors.accent} style={{ fontFamily: fonts.bodySemiBold }}>
                  {movement}%
                </Text>
              </HStack>
              <Slider
                value={movement}
                onChange={(v) => setMovement(Math.floor(v))}
                minValue={0}
                maxValue={100}
                step={1}
              >
                <Slider.Track bg={colors.border} h={8} rounded="full">
                  <Slider.FilledTrack bg={colors.accent} rounded="full" />
                </Slider.Track>
                <Slider.Thumb bg="white" size={10} shadow={3} borderWidth={3} borderColor={colors.accent} />
              </Slider>
            </VStack>
          </VStack>
        );

      case 'nutrition':
        return (
          <VStack space={6} flex={1}>
            <VStack space={2} alignItems="center">
              <MaterialCommunityIcons name="food" size={48} color={colors.pink + 'CC'} />
              <Text fontSize="xl" fontWeight="700" color={colors.foreground} style={{ fontFamily: fonts.heading }}>
                Nutrition
              </Text>
              <Text fontSize="sm" color={colors.mutedForeground} textAlign="center" style={{ fontFamily: fonts.body }}>
                How close were you to your nutrition goals today?
              </Text>
            </VStack>
            <VStack space={4} flex={1} justifyContent="center">
              <HStack justifyContent="space-between" alignItems="center">
                <Text fontSize="lg" fontWeight="700" color={colors.foreground} style={{ fontFamily: fonts.bodySemiBold }}>
                  Nutrition
                </Text>
                <Text fontSize="3xl" fontWeight="900" color={colors.pink + 'CC'} style={{ fontFamily: fonts.bodySemiBold }}>
                  {nutrition}%
                </Text>
              </HStack>
              <Slider
                value={nutrition}
                onChange={(v) => setNutrition(Math.floor(v))}
                minValue={0}
                maxValue={100}
                step={1}
              >
                <Slider.Track bg={colors.border} h={8} rounded="full">
                  <Slider.FilledTrack bg={colors.pink + '80'} rounded="full" />
                </Slider.Track>
                <Slider.Thumb bg="white" size={10} shadow={3} borderWidth={3} borderColor={colors.pink + '80'} />
              </Slider>
            </VStack>
          </VStack>
        );

      case 'sleep':
        return (
          <VStack space={6} flex={1} justifyContent="center">
            <VStack space={2} alignItems="center">
              <MaterialCommunityIcons name="weather-night" size={48} color={colors.pink + 'CC'} />
              <Text fontSize="xl" fontWeight="700" color={colors.foreground} style={{ fontFamily: fonts.heading }}>
                Sleep Hours
              </Text>
              <Text fontSize="sm" color={colors.mutedForeground} textAlign="center" style={{ fontFamily: fonts.body }}>
                How many hours did you sleep last night?
              </Text>
            </VStack>
            <VStack space={6} alignItems="center">
              {/* Sleep Hours */}
              <VStack space={4} alignItems="center" w="100%">
                <HStack justifyContent="center" alignItems="center" space={3}>
                  <Text fontSize="lg" fontWeight="700" color={colors.foreground} style={{ fontFamily: fonts.bodySemiBold }}>
                    Sleep Hours
                  </Text>
                  <Text fontSize="3xl" fontWeight="900" color={colors.pink + 'CC'} style={{ fontFamily: fonts.bodySemiBold }}>
                    {sleepHours}h
                  </Text>
                </HStack>
                <Slider
                  value={sleepHours}
                  onChange={(v) => setSleepHours(Math.floor(v))}
                  minValue={4}
                  maxValue={12}
                  step={1}
                  w="90%"
                >
                  <Slider.Track bg={colors.border} h={8} rounded="full">
                    <Slider.FilledTrack bg={colors.pink + '80'} rounded="full" />
                  </Slider.Track>
                  <Slider.Thumb bg="white" size={10} shadow={3} borderWidth={3} borderColor={colors.pink + '80'} />
                </Slider>
              </VStack>
              
              {/* Sleep Quality Rating */}
              <VStack space={3} alignItems="center" w="100%">
                <Text fontSize="md" fontWeight="700" color={colors.foreground} textAlign="center" style={{ fontFamily: fonts.bodySemiBold }}>
                  How was your sleep quality?
                </Text>
                <HStack space={3} justifyContent="center" alignItems="center">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Pressable
                      key={star}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setSleepQuality(star);
                      }}
                      _pressed={{ opacity: 0.7 }}
                    >
                      <MaterialCommunityIcons
                        name={star <= sleepQuality ? 'star' : 'star-outline'}
                        size={56}
                        color={star <= sleepQuality ? colors.pink + 'CC' : colors.border + '80'}
                      />
                    </Pressable>
                  ))}
                </HStack>
                <Text fontSize="sm" color={colors.mutedForeground} textAlign="center" style={{ fontFamily: fonts.body }}>
                  {sleepQuality} out of 5 stars
                </Text>
              </VStack>
            </VStack>
          </VStack>
        );

      case 'symptoms':
        return (
          <VStack space={6} flex={1} justifyContent="center">
            <VStack space={2} alignItems="center">
              <MaterialCommunityIcons name="medical-bag" size={48} color={colors.pink + 'CC'} />
              <Text fontSize="xl" fontWeight="700" color={colors.foreground} style={{ fontFamily: fonts.heading }}>
                Symptoms
              </Text>
              <Text fontSize="sm" color={colors.mutedForeground} textAlign="center" style={{ fontFamily: fonts.body }}>
                Select any symptoms you experienced today
              </Text>
            </VStack>
            <ScrollView 
              showsVerticalScrollIndicator={false} 
              contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center' }}
            >
              <HStack space={2} flexWrap="wrap" justifyContent="center" alignItems="center">
                {SYMPTOM_OPTIONS.map((symptom) => {
                  const isSelected = selectedSymptoms.includes(symptom.name);
                  return (
                    <Pressable
                      key={symptom.name}
                      onPress={() => handleSymptomToggle(symptom.name)}
                      _pressed={{ opacity: 0.7 }}
                    >
                      <Box
                        px={4}
                        py={3}
                        rounded="lg"
                        bg={isSelected ? colors.pink + '70' : colors.border + '60'}
                        borderWidth={isSelected ? 2 : 1}
                        borderColor={isSelected ? colors.pink + '90' : colors.border + '80'}
                        mb={2}
                      >
                        <HStack alignItems="center" space={2}>
                          <MaterialCommunityIcons
                            name={symptom.icon as any}
                            size={20}
                            color={isSelected ? colors.foreground : colors.mutedForeground}
                          />
                          <Text
                            fontSize="sm"
                            fontWeight={isSelected ? '600' : '400'}
                            color={isSelected ? colors.foreground : colors.mutedForeground}
                            style={{ fontFamily: isSelected ? fonts.bodySemiBold : fonts.body }}
                          >
                            {symptom.label}
                          </Text>
                        </HStack>
                      </Box>
                    </Pressable>
                  );
                })}
              </HStack>
            </ScrollView>
          </VStack>
        );

      case 'complete':
        return (
          <VStack space={6} alignItems="center" flex={1} justifyContent="center">
            <Box
              w={20}
              h={20}
              bg={colors.success + '20'}
              rounded="full"
              justifyContent="center"
              alignItems="center"
            >
              <MaterialCommunityIcons name="check-circle" size={64} color={colors.success} />
            </Box>
            <VStack space={2} alignItems="center">
              <Text fontSize="xl" fontWeight="700" color={colors.foreground} style={{ fontFamily: fonts.heading }}>
                Check-in Complete!
              </Text>
              <Text fontSize="sm" color={colors.mutedForeground} textAlign="center" style={{ fontFamily: fonts.body }}>
                Your garden is growing beautifully.
              </Text>
            </VStack>
            {/* Glass Effect Button */}
            <Box
              bg={colors.pink + '40'}
              borderWidth={1.5}
              borderColor={colors.pink + '60'}
              rounded="2xl"
              px={8}
              py={4}
              style={{
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 8,
                elevation: 3,
              }}
            >
              <Pressable
                onPress={() => {
                  setCurrentStep('start');
                  loadAllData();
                }}
                _pressed={{ opacity: 0.8 }}
              >
                <Text
                  fontSize="md"
                  fontWeight="600"
                  color={colors.foreground}
                  textAlign="center"
                  style={{ fontFamily: fonts.bodySemiBold }}
                >
                  Done
                </Text>
              </Pressable>
            </Box>
          </VStack>
        );

      default:
        return null;
    }
  };

  if (loading) {
    return (
      <MainLayout>
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
          <Center flex={1}>
            <Spinner size="lg" color={colors.primary} />
            <Text mt={3} color={colors.mutedForeground}>Loading...</Text>
          </Center>
        </SafeAreaView>
      </MainLayout>
    );
  }

  const currentIndex = STEPS.indexOf(currentStep);
  const canGoBack = currentIndex > 0 && currentStep !== 'complete';
  const canGoNext = currentIndex < STEPS.length - 1 && currentStep !== 'complete';
  const isLastStep = currentStep === 'symptoms';

  return (
    <MainLayout>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        {/* Maximalist Botanical Background */}
        <BotanicalBackground variant="home" opacity={0.12} />
        <LargeFlowerDecoration type="lily" size={400} position="top-right" opacity={0.15} />
        <LargeFlowerDecoration type="lotus" size={350} position="bottom-left" opacity={0.12} />
        <LargeFlowerDecoration type="pansy" size={300} position="top-left" opacity={0.1} />
        
        <VStack flex={1} px={4} py={4} space={3} style={{ zIndex: 1 }}>
          {/* AI-Powered Affirmation */}
          <Box
            bg={colors.dustyRose + '15'}
            rounded="2xl"
            p={4}
            borderWidth={1}
            borderColor={colors.dustyRose + '30'}
            alignItems="center"
          >
            <Text
              fontSize="md"
              fontWeight="500"
              color={colors.foreground}
              textAlign="center"
              fontStyle="italic"
              style={{ fontFamily: fonts.body }}
              lineHeight={24}
            >
              "{affirmation}"
            </Text>
          </Box>

          {/* Two Column Layout */}
          <HStack space={4} alignItems="stretch" flex={1}>
            {/* LEFT COLUMN: Christmas Tree with Month Selector */}
            <VStack flex={1} space={3}>
              <Box 
                flex={1} 
                bg={colors.card + 'CC'} 
                rounded="2xl" 
                p={6}
                shadow={2} 
                borderWidth={1} 
                borderColor={colors.border}
              >
                <VStack space={5} alignItems="center" flex={1} justifyContent="space-evenly">
                  {/* Month Selector - Compact version */}
                  <VStack space={2} w="100%">
                    <HStack justifyContent="space-between" alignItems="center" w="100%">
                      <Pressable
                        onPress={() => {
                          if (selectedMonthIndex < monthsData.length - 1) {
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                            setSelectedMonthIndex(selectedMonthIndex + 1);
                          }
                        }}
                        disabled={selectedMonthIndex >= monthsData.length - 1}
                        opacity={selectedMonthIndex >= monthsData.length - 1 ? 0.3 : 1}
                        _pressed={{ opacity: 0.7 }}
                      >
                        <Box
                          w={10}
                          h={10}
                          rounded="full"
                          bg={selectedMonthIndex >= monthsData.length - 1 ? colors.border : colors.primary + '20'}
                          justifyContent="center"
                          alignItems="center"
                        >
                          <MaterialCommunityIcons
                            name="chevron-left"
                            size={20}
                            color={selectedMonthIndex >= monthsData.length - 1 ? colors.mutedForeground : colors.primary}
                          />
                        </Box>
                      </Pressable>
                      
                      <VStack space={0.5} alignItems="center" flex={1} px={4}>
                        <Text
                          fontSize="2xl"
                          fontWeight="700"
                          color={colors.primary}
                          style={{ fontFamily: fonts.heading }}
                        >
                          {selectedMonth ? formatMonth(selectedMonth.month) : 'Loading...'}
                        </Text>
                        {isCurrentMonth && (
                          <Box
                            px={3}
                            py={0.5}
                            bg={colors.primary + '20'}
                            rounded="full"
                          >
                            <Text
                              fontSize="2xs"
                              color={colors.primary}
                              style={{ fontFamily: fonts.bodySemiBold }}
                            >
                              Current Month
                            </Text>
                          </Box>
                        )}
                      </VStack>
                      
                      <Pressable
                        onPress={() => {
                          if (selectedMonthIndex > 0) {
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                            setSelectedMonthIndex(selectedMonthIndex - 1);
                          }
                        }}
                        disabled={selectedMonthIndex === 0}
                        opacity={selectedMonthIndex === 0 ? 0.3 : 1}
                        _pressed={{ opacity: 0.7 }}
                      >
                        <Box
                          w={10}
                          h={10}
                          rounded="full"
                          bg={selectedMonthIndex === 0 ? colors.border : colors.primary + '20'}
                          justifyContent="center"
                          alignItems="center"
                        >
                          <MaterialCommunityIcons
                            name="chevron-right"
                            size={20}
                            color={selectedMonthIndex === 0 ? colors.mutedForeground : colors.primary}
                          />
                        </Box>
                      </Pressable>
                    </HStack>
                    
                    {/* Month Pills - Centered and Bigger */}
                    <ScrollView 
                      ref={scrollViewRef}
                      horizontal 
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={{ justifyContent: 'center', alignItems: 'center' }}
                    >
                      <HStack space={3} px={2} flexDirection="row-reverse" justifyContent="center" alignItems="center">
                        {monthsData.map((month, index) => {
                          const isSelected = selectedMonthIndex === index;
                          const isCurrent = index === 0;
                          return (
                            <Pressable
                              key={index}
                              onPress={() => {
                                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                setSelectedMonthIndex(index);
                              }}
                              _pressed={{ opacity: 0.7 }}
                            >
                              <Box
                                px={4}
                                py={2.5}
                                rounded="full"
                                bg={isSelected ? colors.primary : isCurrent ? colors.primary + '30' : colors.border}
                                borderWidth={isSelected ? 0 : isCurrent ? 1 : 1}
                                borderColor={isCurrent ? colors.primary : colors.border}
                              >
                                <Text
                                  fontSize="xs"
                                  fontWeight={isSelected ? '700' : isCurrent ? '600' : '500'}
                                  color={isSelected ? colors.creamLight : isCurrent ? colors.primary : colors.mutedForeground}
                                  style={{ fontFamily: isSelected ? fonts.bodySemiBold : isCurrent ? fonts.bodySemiBold : fonts.body }}
                                >
                                  {formatMonthShort(month.month)}
                                </Text>
                              </Box>
                            </Pressable>
                          );
                        })}
                      </HStack>
                    </ScrollView>
                  </VStack>

                  {/* Christmas Tree Visualization - MUCH LARGER */}
                  <Box
                    w={280}
                    h={280}
                    bg={colors.creamLight}
                    borderRadius={140}
                    justifyContent="center"
                    alignItems="center"
                    shadow={4}
                    borderWidth={3}
                    borderColor={colors.border}
                    overflow="hidden"
                  >
                    <ChristmasTree score={selectedMonth?.score || 0} size={260} />
                  </Box>

                  {/* Month Stats - More prominent */}
                  <VStack space={3} alignItems="center" w="100%">
                    <HStack space={4} justifyContent="center">
                      <VStack alignItems="center" space={1}>
                        <Text
                          fontSize="xs"
                          color={colors.mutedForeground}
                          style={{ fontFamily: fonts.body }}
                        >
                          Days Logged
                        </Text>
                        <Text
                          fontSize="xl"
                          fontWeight="700"
                          color={colors.foreground}
                          style={{ fontFamily: fonts.bodySemiBold }}
                        >
                          {selectedMonth?.daysLogged || 0}/{selectedMonth?.totalDays || 30}
                        </Text>
                      </VStack>
                      <Box w={0.5} h={10} bg={colors.border} />
                      <VStack alignItems="center" space={1}>
                        <Text
                          fontSize="xs"
                          color={colors.mutedForeground}
                          style={{ fontFamily: fonts.body }}
                        >
                          Growth Score
                        </Text>
                        <Text
                          fontSize="xl"
                          fontWeight="700"
                          color={colors.primary}
                          style={{ fontFamily: fonts.bodySemiBold }}
                        >
                          {selectedMonth?.score || 0}%
                        </Text>
                      </VStack>
                    </HStack>
                  </VStack>
                </VStack>
              </Box>

              {/* Info Box - More Compact */}
              <Box bg={colors.primary + '15'} rounded="2xl" p={3} borderWidth={1} borderColor={colors.primary + '30'}>
                <VStack space={1.5}>
                  <HStack alignItems="center" space={2}>
                    <MaterialCommunityIcons name="information" size={18} color={colors.primary} />
                    <Text
                      fontSize="sm"
                      fontWeight="700"
                      color={colors.primary}
                      style={{ fontFamily: fonts.heading }}
                    >
                      How Your Tree Grows
                    </Text>
                  </HStack>
                  <VStack space={1}>
                    <Text
                      fontSize="2xs"
                      color={colors.foreground}
                      style={{ fontFamily: fonts.body }}
                      lineHeight={14}
                    >
                      Your tree grows based on consistency and effort:
                    </Text>
                    <VStack space={0.5} pl={2}>
                      <HStack space={1.5} alignItems="flex-start">
                        <Text fontSize="2xs" color={colors.primary} style={{ fontFamily: fonts.bodySemiBold }}>•</Text>
                        <Text fontSize="2xs" color={colors.foreground} style={{ fontFamily: fonts.body }} flex={1} lineHeight={14}>
                          <Text style={{ fontFamily: fonts.bodySemiBold }}>0-25%:</Text> Trunk only
                        </Text>
                      </HStack>
                      <HStack space={1.5} alignItems="flex-start">
                        <Text fontSize="2xs" color={colors.primary} style={{ fontFamily: fonts.bodySemiBold }}>•</Text>
                        <Text fontSize="2xs" color={colors.foreground} style={{ fontFamily: fonts.body }} flex={1} lineHeight={14}>
                          <Text style={{ fontFamily: fonts.bodySemiBold }}>25-50%:</Text> First layer
                        </Text>
                      </HStack>
                      <HStack space={1.5} alignItems="flex-start">
                        <Text fontSize="2xs" color={colors.primary} style={{ fontFamily: fonts.bodySemiBold }}>•</Text>
                        <Text fontSize="2xs" color={colors.foreground} style={{ fontFamily: fonts.body }} flex={1} lineHeight={14}>
                          <Text style={{ fontFamily: fonts.bodySemiBold }}>50-75%:</Text> Second layer
                        </Text>
                      </HStack>
                      <HStack space={1.5} alignItems="flex-start">
                        <Text fontSize="2xs" color={colors.primary} style={{ fontFamily: fonts.bodySemiBold }}>•</Text>
                        <Text fontSize="2xs" color={colors.foreground} style={{ fontFamily: fonts.body }} flex={1} lineHeight={14}>
                          <Text style={{ fontFamily: fonts.bodySemiBold }}>75-100%:</Text> Full tree with star
                        </Text>
                      </HStack>
                    </VStack>
                    <Box mt={1} pt={1} borderTopWidth={1} borderTopColor={colors.primary + '20'}>
                      <Text
                        fontSize="2xs"
                        color={colors.primary}
                        style={{ fontFamily: fonts.bodySemiBold }}
                        fontStyle="italic"
                        textAlign="center"
                      >
                        Keep going! 🌟
                      </Text>
                    </Box>
                  </VStack>
                </VStack>
              </Box>
            </VStack>

            {/* RIGHT COLUMN: Step-by-Step Check-In */}
              <Box flex={1} bg={colors.card + 'CC'} rounded="2xl" p={4} shadow={2} borderWidth={1} borderColor={colors.border}>
                <VStack space={3} flex={1}>
                  {/* Step Indicator */}
                  {currentStep !== 'start' && currentStep !== 'complete' && (
                    <HStack justifyContent="center" space={1.5} mb={1}>
                      {STEPS.slice(1, -1).map((step, index) => {
                        const stepIndex = STEPS.indexOf(step);
                        const isActive = stepIndex === currentIndex;
                        const isCompleted = stepIndex < currentIndex;
                        return (
                          <Box
                            key={step}
                            w={2.5}
                            h={2.5}
                            rounded="full"
                            bg={isActive || isCompleted ? colors.primary : colors.border}
                            opacity={isActive ? 1 : isCompleted ? 0.6 : 0.3}
                          />
                        );
                      })}
                    </HStack>
                  )}

                  {/* Step Content */}
                  <Box flex={1} justifyContent="center">
                    {renderCheckInStep()}
                  </Box>

                  {/* Navigation Arrows */}
                  {currentStep !== 'start' && currentStep !== 'complete' && (
                    <HStack justifyContent="space-between" alignItems="center" pt={3} borderTopWidth={1} borderTopColor={colors.border}>
                      <Pressable
                        onPress={handleBack}
                        disabled={!canGoBack}
                        opacity={canGoBack ? 1 : 0.3}
                        _pressed={{ opacity: 0.7 }}
                      >
                        <HStack alignItems="center" space={2}>
                          <MaterialCommunityIcons
                            name="arrow-left"
                            size={24}
                            color={canGoBack ? colors.primary : colors.mutedForeground}
                          />
                          <Text
                            fontSize="md"
                            fontWeight="600"
                            color={canGoBack ? colors.primary : colors.mutedForeground}
                            style={{ fontFamily: fonts.bodySemiBold }}
                          >
                            Back
                          </Text>
                        </HStack>
                      </Pressable>

                      {isLastStep ? (
                        <Box
                          bg={colors.pink + '40'}
                          borderWidth={1.5}
                          borderColor={colors.pink + '60'}
                          rounded="xl"
                          px={6}
                          py={3}
                          style={{
                            shadowColor: '#000',
                            shadowOffset: { width: 0, height: 2 },
                            shadowOpacity: 0.1,
                            shadowRadius: 8,
                            elevation: 3,
                          }}
                        >
                          <Pressable onPress={handleSave} disabled={saving} _pressed={{ opacity: 0.8 }} opacity={saving ? 0.6 : 1}>
                            <HStack alignItems="center" justifyContent="center" space={2}>
                              {saving ? (
                                <Spinner color={colors.foreground} size="sm" />
                              ) : (
                                <MaterialCommunityIcons name="check" size={20} color={colors.foreground} />
                              )}
                              <Text
                                fontSize="md"
                                fontWeight="600"
                                color={colors.foreground}
                                style={{ fontFamily: fonts.bodySemiBold }}
                              >
                                Save
                              </Text>
                            </HStack>
                          </Pressable>
                        </Box>
                      ) : (
                        <Pressable
                          onPress={handleNext}
                          _pressed={{ opacity: 0.7 }}
                        >
                          <HStack alignItems="center" space={2}>
                            <Text
                              fontSize="md"
                              fontWeight="600"
                              color={colors.primary}
                              style={{ fontFamily: fonts.bodySemiBold }}
                            >
                              Next
                            </Text>
                            <MaterialCommunityIcons
                              name="arrow-right"
                              size={24}
                              color={colors.primary}
                            />
                          </HStack>
                        </Pressable>
                      )}
                    </HStack>
                  )}
                </VStack>
              </Box>
            </HStack>
          </VStack>
      </SafeAreaView>
    </MainLayout>
  );
}
