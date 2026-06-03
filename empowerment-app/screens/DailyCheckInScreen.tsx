import React, { useState } from 'react';
import {
  Box,
  VStack,
  Text,
  HStack,
  Pressable,
  ScrollView,
  Button,
  Center,
  Slider,
  Input,
  Checkbox,
} from 'native-base';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuthFetch } from '../hooks/useAuthFetch';
import { Animated, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import ShojiTransition from '../components/ShojiTransition';
import SakuraPetals from '../components/SakuraPetals';
import RippleButton from '../components/RippleButton';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';

interface DailyCheckInScreenProps {
  onComplete?: () => void;
}

type MoodType = 'happy' | 'calm' | 'okay' | 'low' | 'frustrated' | 'tired';

const MOOD_OPTIONS: { value: MoodType; label: string; icon: string; emoji: string }[] = [
  { value: 'happy', label: 'Happy', icon: 'emoticon-happy', emoji: '😊' },
  { value: 'calm', label: 'Calm', icon: 'emoticon-cool', emoji: '😌' },
  { value: 'okay', label: 'Okay', icon: 'emoticon-neutral', emoji: '😐' },
  { value: 'low', label: 'Low', icon: 'emoticon-sad', emoji: '😔' },
  { value: 'frustrated', label: 'Frustrated', icon: 'emoticon-angry', emoji: '😤' },
  { value: 'tired', label: 'Tired', icon: 'emoticon-tired', emoji: '🥱' },
];

const SYMPTOM_OPTIONS = [
  { name: 'hotFlashes', label: 'Hot Flashes', icon: '🔥' },
  { name: 'nightSweats', label: 'Night Sweats', icon: '💧' },
  { name: 'brainFog', label: 'Brain Fog', icon: '☁️' },
  { name: 'moodSwings', label: 'Mood Swings', icon: '🌊' },
  { name: 'jointPain', label: 'Joint Pain', icon: '🦴' },
  { name: 'headaches', label: 'Headaches', icon: '🤕' },
  { name: 'fatigue', label: 'Fatigue', icon: '😴' },
  { name: 'anxiety', label: 'Anxiety', icon: '😰' },
  { name: 'irritability', label: 'Irritability', icon: '😠' },
];

type CheckInStep = 'mood' | 'movement' | 'nutrition' | 'sleep' | 'symptoms' | 'keywords';

export default function DailyCheckInScreen({ onComplete }: DailyCheckInScreenProps) {
  const { authFetch } = useAuthFetch();
  const [currentStep, setCurrentStep] = useState<CheckInStep>('mood');
  const [slideAnim] = useState(new Animated.Value(0));
  const [showShoji, setShowShoji] = useState(false);
  const [showPetals, setShowPetals] = useState(false);
  
  // Form state
  const [mood, setMood] = useState<MoodType>('okay');
  const [movement, setMovement] = useState<number>(75);
  const [nutrition, setNutrition] = useState<number>(90);
  const [sleepHours, setSleepHours] = useState<number>(7);
  const [sleepQuality, setSleepQuality] = useState<number>(3);
  const [selectedSymptoms, setSelectedSymptoms] = useState<Array<{name: string, severity: number}>>([]);
  const [dayKeywords, setDayKeywords] = useState<string>('');

  const steps: CheckInStep[] = ['mood', 'movement', 'nutrition', 'sleep', 'symptoms', 'keywords'];
  const currentStepIndex = steps.indexOf(currentStep);

  const handleNext = () => {
    if (currentStepIndex < steps.length - 1) {
      // Shoji transition
      setShowShoji(true);
      setTimeout(() => {
        setCurrentStep(steps[currentStepIndex + 1]);
        setTimeout(() => setShowShoji(false), 100);
      }, 200);
    }
  };

  const handleBack = () => {
    if (currentStepIndex > 0) {
      // Shoji transition
      setShowShoji(true);
      setTimeout(() => {
        setCurrentStep(steps[currentStepIndex - 1]);
        setTimeout(() => setShowShoji(false), 100);
      }, 200);
    }
  };

  const handleSymptomToggle = (symptomName: string, severity: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedSymptoms(prev => {
      const existing = prev.find(s => s.name === symptomName);
      if (existing) {
        if (existing.severity === severity) {
          // Remove if same severity clicked
          return prev.filter(s => s.name !== symptomName);
        } else {
          // Update severity
          return prev.map(s => s.name === symptomName ? { name: symptomName, severity } : s);
        }
      } else {
        // Add new
        return [...prev, { name: symptomName, severity }];
      }
    });
  };

  const handleSave = async () => {
    try {
      // Convert mood to backend format if needed
      const backendMood = mood === 'happy' ? 'great' : 
                         mood === 'calm' ? 'good' : 
                         mood === 'frustrated' ? 'struggling' : mood;

      // Calculate energy based on mood, sleep, and symptoms
      let energyScore = 3; // Default
      if (mood === 'happy' || mood === 'calm') energyScore = 4;
      else if (mood === 'low' || mood === 'frustrated' || mood === 'tired') energyScore = 2;
      
      // Adjust based on sleep
      if (sleepHours >= 7 && sleepQuality >= 4) energyScore = Math.min(5, energyScore + 1);
      else if (sleepHours < 6 || sleepQuality <= 2) energyScore = Math.max(1, energyScore - 1);
      
      // Adjust based on symptoms
      if (selectedSymptoms.length > 2) energyScore = Math.max(1, energyScore - 1);

      const response = await authFetch('/api/logs/daily', {
        method: 'POST',
        body: JSON.stringify({
          energy: energyScore,
          mood: backendMood,
          movement,
          nutrition,
          sleepHours,
          sleepQuality,
          symptoms: selectedSymptoms,
          dayKeywords: dayKeywords.split(',').map(k => k.trim()).filter(k => k),
        }),
      });
      
      const data = await response.json();
      if (data.success) {
        // Haptic feedback for success
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        
        // Trigger plant calculation
        authFetch('/api/plant/calculate', { method: 'POST' }).catch(() => {});
        
        // Show sakura petals celebration
        setShowPetals(true);
        setTimeout(() => setShowPetals(false), 3000);
        
        // Navigate back after celebration
        if (onComplete) {
          setTimeout(() => onComplete(), 3500);
        }
      } else {
        alert('Failed to save: ' + (data.error || 'Unknown error'));
      }
    } catch (err: any) {
      alert('Error: ' + (err?.message || 'Unknown error'));
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 'mood':
        return (
          <Box bg={colors.card} p={8} rounded="3xl" shadow={1} borderWidth={1} borderColor={colors.border} minH={400}>
            <VStack space={6} alignItems="center">
              <MaterialCommunityIcons name="emoticon" size={48} color={colors.primary} />
              <Text fontSize="2xl" fontWeight="700" color={colors.foreground} textAlign="center">
                How are you feeling today?
              </Text>
                      <Text fontSize="md" color={colors.mutedForeground} textAlign="center">
                Select your mood
              </Text>
              <HStack flexWrap="wrap" justifyContent="center" space={4} mt={4}>
                {MOOD_OPTIONS.map((option) => (
                  <Pressable 
                    key={option.value} 
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setMood(option.value);
                    }}
                  >
                    <VStack 
                      alignItems="center" 
                      space={2} 
                      p={4} 
                      bg={mood === option.value ? colors.primary + '30' : colors.background} 
                      rounded="2xl" 
                      minW={100}
                      shadow={mood === option.value ? 2 : 0}
                      borderWidth={mood === option.value ? 2 : 1}
                      borderColor={mood === option.value ? colors.primary : colors.border}
                    >
                      <Text fontSize="4xl">{option.emoji}</Text>
                      <Text 
                        fontSize="sm" 
                        fontWeight={mood === option.value ? '700' : '500'} 
                        color={colors.foreground}
                        style={{ fontFamily: mood === option.value ? fonts.bodySemiBold : fonts.body }}
                      >
                        {option.label}
                      </Text>
                    </VStack>
                  </Pressable>
                ))}
              </HStack>
            </VStack>
          </Box>
        );
      
      case 'movement':
        return (
          <Box bg={colors.card} p={8} rounded="3xl" shadow={1} borderWidth={1} borderColor={colors.border} minH={400}>
            <VStack space={6} alignItems="center">
              <MaterialCommunityIcons name="run" size={48} color={colors.accent} />
              <Text fontSize="2xl" fontWeight="700" color={colors.foreground} textAlign="center">
                Movement
              </Text>
                      <Text fontSize="md" color={colors.mutedForeground} textAlign="center">
                How close were you to your movement goal today?
              </Text>
              <Box w="100%" mt={4}>
                <HStack justifyContent="space-between" mb={4}>
                  <Text fontSize="lg" fontWeight="700" color={colors.foreground}>Movement</Text>
                  <Text fontSize="2xl" fontWeight="900" color={colors.accent}>{movement}%</Text>
                </HStack>
                <Slider value={movement} onChange={v => setMovement(Math.floor(v))} minValue={0} maxValue={100} step={1}>
                  <Slider.Track bg={colors.border} h={8} rounded="full">
                    <Slider.FilledTrack bg={colors.accent} rounded="full" />
                  </Slider.Track>
                  <Slider.Thumb bg="white" size={10} shadow={3} borderWidth={3} borderColor={colors.accent} />
                </Slider>
                <Text fontSize="xs" color={colors.mutedForeground} mt={2} textAlign="center">
                  Every step counts 🌿
                </Text>
              </Box>
            </VStack>
          </Box>
        );
      
      case 'nutrition':
        return (
          <Box bg={colors.card} p={8} rounded="3xl" shadow={1} borderWidth={1} borderColor={colors.border} minH={400}>
            <VStack space={6} alignItems="center">
              <MaterialCommunityIcons name="food" size={48} color={colors.chart2} />
              <Text fontSize="2xl" fontWeight="700" color={colors.foreground} textAlign="center">
                Nutrition
              </Text>
                      <Text fontSize="md" color={colors.mutedForeground} textAlign="center">
                How close were you to your nutrition goals today?
              </Text>
              <Box w="100%" mt={4}>
                <HStack justifyContent="space-between" mb={4}>
                      <Text fontSize="lg" fontWeight="700" color={colors.foreground}>Nutrition</Text>
                      <Text fontSize="2xl" fontWeight="900" color={colors.chart2}>{nutrition}%</Text>
                </HStack>
                <Slider value={nutrition} onChange={v => setNutrition(Math.floor(v))} minValue={0} maxValue={100} step={1}>
                  <Slider.Track bg={colors.border} h={8} rounded="full">
                        <Slider.FilledTrack bg={colors.chart2} rounded="full" />
                      </Slider.Track>
                      <Slider.Thumb bg="white" size={10} shadow={3} borderWidth={3} borderColor={colors.chart2} />
                </Slider>
              </Box>
            </VStack>
          </Box>
        );
      
      case 'sleep':
        return (
          <Box bg={colors.border + '80'} p={8} rounded="3xl" shadow={1} borderWidth={1} borderColor={colors.border} minH={400}>
            <VStack space={6} alignItems="center">
              <MaterialCommunityIcons name="weather-night" size={48} color={colors.primary} />
              <Text 
                fontSize="2xl" 
                fontWeight="700" 
                color={colors.foreground} 
                textAlign="center"
                style={{ fontFamily: fonts.headingLight }}
              >
                Sleep
              </Text>
              <Text 
                fontSize="md" 
                color={colors.mutedForeground} 
                textAlign="center"
                style={{ fontFamily: fonts.body }}
              >
                How did you sleep last night?
              </Text>
              <VStack w="100%" mt={4} space={6}>
                <VStack space={3}>
                  <Text fontSize="lg" fontWeight="700" color={colors.foreground}>Sleep Hours</Text>
                  <HStack justifyContent="space-between" alignItems="center">
                    <Text fontSize="sm" color={colors.mutedForeground}>0</Text>
                    <Text fontSize="3xl" fontWeight="900" color={colors.primary}>{sleepHours}h</Text>
                    <Text fontSize="sm" color={colors.mutedForeground}>12</Text>
                  </HStack>
                  <Slider value={sleepHours} onChange={v => setSleepHours(Math.floor(v))} minValue={0} maxValue={12} step={0.5}>
                    <Slider.Track bg={colors.border} h={6} rounded="full">
                      <Slider.FilledTrack bg={colors.primary} rounded="full" />
                    </Slider.Track>
                    <Slider.Thumb bg="white" size={8} shadow={2} borderWidth={2} borderColor={colors.primary} />
                  </Slider>
                </VStack>
                <VStack space={3}>
                  <Text fontSize="lg" fontWeight="700" color={colors.foreground}>Sleep Quality</Text>
                  <HStack justifyContent="space-between" bg={colors.background} p={2} rounded="full">
                    {[1, 2, 3, 4, 5].map((num) => (
                      <Pressable key={num} onPress={() => setSleepQuality(num)} flex={1}>
                        <Center py={3} rounded="full" bg={sleepQuality === num ? colors.primary : 'transparent'}>
                          <Text fontSize="xl">{num <= sleepQuality ? '⭐' : '☆'}</Text>
                        </Center>
                      </Pressable>
                    ))}
                  </HStack>
                </VStack>
              </VStack>
            </VStack>
          </Box>
        );
      
      case 'symptoms':
        return (
          <Box bg={colors.card} p={8} rounded="3xl" shadow={1} borderWidth={1} borderColor={colors.border} minH={400}>
            <VStack space={6} alignItems="center">
              <MaterialCommunityIcons name="water" size={48} color={colors.accent} />
              <Text fontSize="2xl" fontWeight="700" color={colors.foreground} textAlign="center">
                Symptoms
              </Text>
                      <Text fontSize="md" color={colors.mutedForeground} textAlign="center">
                Did you experience any symptoms today? Tap to select severity
              </Text>
              <ScrollView w="100%" maxH={300} mt={4}>
                <VStack space={3}>
                  {SYMPTOM_OPTIONS.map((symptom) => {
                    const selected = selectedSymptoms.find(s => s.name === symptom.name);
                    return (
                      <Box key={symptom.name} bg={selected ? colors.accent + '20' : colors.background} p={4} rounded="xl" borderWidth={selected ? 2 : 1} borderColor={selected ? colors.accent : colors.border}>
                        <HStack justifyContent="space-between" alignItems="center">
                          <HStack space={3} alignItems="center">
                            <Text fontSize="2xl">{symptom.icon}</Text>
                            <Text fontSize="md" fontWeight="600" color={colors.foreground}>{symptom.label}</Text>
                          </HStack>
                          <HStack space={2}>
                            {[1, 2, 3].map((severity) => (
                              <Pressable key={severity} onPress={() => handleSymptomToggle(symptom.name, severity)}>
                                <Box w={8} h={8} rounded="full" bg={selected?.severity === severity ? colors.accent : colors.border} borderWidth={selected?.severity === severity ? 2 : 0} borderColor={colors.accent} />
                              </Pressable>
                            ))}
                          </HStack>
                        </HStack>
                      </Box>
                    );
                  })}
                </VStack>
              </ScrollView>
            </VStack>
          </Box>
        );
      
      case 'keywords':
        return (
          <Box bg={colors.card} p={8} rounded="3xl" shadow={1} borderWidth={1} borderColor={colors.border} minH={400}>
            <VStack space={6} alignItems="center">
              <MaterialCommunityIcons name="pen" size={48} color={colors.primary} />
              <Text 
                fontSize="2xl" 
                fontWeight="700" 
                color={colors.foreground} 
                textAlign="center"
                style={{ fontFamily: fonts.headingLight }}
              >
                Day Keywords
              </Text>
              <Text 
                fontSize="md" 
                color={colors.mutedForeground} 
                textAlign="center"
                style={{ fontFamily: fonts.body }}
              >
                Describe your day in a few words (separate with commas)
              </Text>
              <Input
                w="100%"
                value={dayKeywords}
                onChangeText={setDayKeywords}
                placeholder="peaceful, productive, challenging..."
                bg={colors.background}
                borderColor={colors.border}
                rounded="xl"
                fontSize="md"
                p={4}
                _focus={{ borderColor: colors.primary }}
                multiline
                h={32}
              />
              <Text fontSize="xs" color={colors.mutedForeground} textAlign="center">
                Separate with commas (e.g., peaceful, productive, challenging)
              </Text>
            </VStack>
          </Box>
        );
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      {showPetals && <SakuraPetals count={20} duration={3000} />}
      <ShojiTransition visible={showShoji} direction={currentStepIndex > steps.indexOf(currentStep) ? 'left' : 'right'} />
      <ScrollView showsVerticalScrollIndicator={false}>
        <VStack space={6} px={6} py={8}>
          {/* Header */}
          <VStack space={1}>
                    <Text fontSize="xs" fontWeight="800" color={colors.mutedForeground} letterSpacing="1.5">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).toUpperCase()}
            </Text>
                    <Text 
              fontSize="3xl" 
              fontWeight="800" 
              color={colors.foreground}
              style={{ fontFamily: fonts.heading }}
            >
              Daily Check-In
            </Text>
            <Text 
              fontSize="sm" 
              color={colors.mutedForeground}
              style={{ fontFamily: fonts.body }}
            >
              Step {currentStepIndex + 1} of {steps.length}
            </Text>
          </VStack>

          {/* Step Content */}
          {renderStep()}

          {/* Navigation */}
          <HStack space={4} mt={6}>
            {currentStepIndex > 0 && (
              <RippleButton
                onPress={handleBack}
                rippleColor={colors.border}
                style={{ flex: 1 }}
              >
                <Box flex={1} bg={colors.border} rounded="2xl" h={14} justifyContent="center" alignItems="center">
                  <Text fontSize="md" fontWeight="700" color={colors.foreground}>Back</Text>
                </Box>
              </RippleButton>
            )}
            {currentStepIndex < steps.length - 1 ? (
              <RippleButton
                onPress={handleNext}
                rippleColor={colors.primary}
                style={{ flex: 1 }}
              >
                <Box flex={1} bg={colors.primary} rounded="2xl" h={14} justifyContent="center" alignItems="center">
                  <Text fontSize="md" fontWeight="700" color={colors.card}>Next</Text>
                </Box>
              </RippleButton>
            ) : (
              <RippleButton
                onPress={handleSave}
                rippleColor={colors.chart1}
                style={{ flex: 1 }}
              >
                <Box flex={1} bg={colors.chart1} rounded="2xl" h={14} justifyContent="center" alignItems="center">
                  <HStack space={2} alignItems="center">
                    <MaterialCommunityIcons name="check" size={20} color={colors.card} />
                    <Text fontSize="md" fontWeight="700" color={colors.card}>Complete</Text>
                  </HStack>
                </Box>
              </RippleButton>
            )}
          </HStack>

          {/* Progress Dots */}
          <HStack justifyContent="center" space={2} mt={4}>
            {steps.map((_, index) => (
              <Box
                key={index}
                w={2}
                h={2}
                rounded="full"
                bg={index <= currentStepIndex ? colors.primary : colors.border}
              />
            ))}
          </HStack>

          <Box h={10} />
        </VStack>
      </ScrollView>
    </SafeAreaView>
  );
}
