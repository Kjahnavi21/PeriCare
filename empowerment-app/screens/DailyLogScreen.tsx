import React, { useState, useEffect } from 'react';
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
} from 'native-base';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import MoodPopup from './MoodPopup';
import { colors } from '../theme/colors';

// Perimenopause symptoms
const SYMPTOMS = [
  { id: 'hot-flashes', label: 'Hot Flashes', icon: 'fire' },
  { id: 'night-sweats', label: 'Night Sweats', icon: 'weather-night' },
  { id: 'mood-swings', label: 'Mood Swings', icon: 'emoticon-confused' },
  { id: 'fatigue', label: 'Fatigue', icon: 'sleep' },
  { id: 'insomnia', label: 'Insomnia', icon: 'sleep-off' },
  { id: 'anxiety', label: 'Anxiety', icon: 'alert-circle' },
  { id: 'brain-fog', label: 'Brain Fog', icon: 'cloud' },
  { id: 'bloating', label: 'Bloating', icon: 'stomach' },
  { id: 'cramps', label: 'Cramps', icon: 'lightning-bolt' },
  { id: 'headache', label: 'Headache', icon: 'head' },
  { id: 'joint-pain', label: 'Joint Pain', icon: 'arm-flex' },
  { id: 'low-libido', label: 'Low Libido', icon: 'heart-outline' },
  { id: 'discharge', label: 'Discharge', icon: 'water' },
  { id: 'breast-tenderness', label: 'Breast Tenderness', icon: 'heart-pulse' },
];

export default function DailyLogScreen() {
  const [showMoodPopup, setShowMoodPopup] = useState(true);
  const [initialMood, setInitialMood] = useState('');
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [movement, setMovement] = useState<number>(50);
  const [nutrition, setNutrition] = useState<number>(50);

  const handleMoodComplete = (mood: string) => {
    setInitialMood(mood);
    setShowMoodPopup(false);
  };

  const toggleSymptom = (symptomId: string) => {
    if (selectedSymptoms.includes(symptomId)) {
      setSelectedSymptoms(selectedSymptoms.filter(id => id !== symptomId));
    } else {
      setSelectedSymptoms([...selectedSymptoms, symptomId]);
    }
  };

  const handleSave = async () => {
    const logData = {
      initialMood,
      symptoms: selectedSymptoms,
      movement,
      nutrition,
      date: new Date().toISOString(),
    };

    console.log('Saving daily log:', logData);

    // TODO: Replace with actual API call
    // try {
    //   const response = await fetch('YOUR_API_URL/api/logs', {
    //     method: 'POST',
    //     headers: { 'Content-Type': 'application/json' },
    //     body: JSON.stringify(logData),
    //   });
    //   const data = await response.json();
    //   if (data.success) alert('Log saved!');
    // } catch (err) {
    //   console.error('Error:', err);
    // }

    alert('Daily log saved! 💚');
  };

  const currentDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  return (
    <>
      <MoodPopup isOpen={showMoodPopup} onComplete={handleMoodComplete} />
      
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <ScrollView showsVerticalScrollIndicator={false}>
          <VStack space={6} px={5} py={6}>
            
            {/* Header */}
            <VStack space={1}>
              <Text fontSize="xs" fontWeight="700" color={colors.mutedForeground} letterSpacing="1.5">
                {currentDate.toUpperCase()}
              </Text>
              <Text fontSize="3xl" fontWeight="800" color={colors.foreground}>
                Daily Check-in
              </Text>
              {initialMood && initialMood !== 'skipped' && (
                <Text fontSize="sm" color={colors.primary} mt={1}>
                  Feeling {initialMood} today ✨
                </Text>
              )}
            </VStack>

            {/* Symptoms Selection */}
            <Box bg={colors.card} p={6} rounded="3xl" shadow={2}>
              <HStack alignItems="center" space={2} mb={4}>
                <MaterialCommunityIcons name="clipboard-pulse" size={24} color={colors.primary} />
                <Text fontSize="lg" fontWeight="800" color={colors.foreground}>
                  Today's Symptoms
                </Text>
              </HStack>
              
              <Text fontSize="sm" color={colors.mutedForeground} mb={4}>
                Select any symptoms you're experiencing
              </Text>

              <HStack flexWrap="wrap" space={2}>
                {SYMPTOMS.map((symptom) => (
                  <Pressable
                    key={symptom.id}
                    onPress={() => toggleSymptom(symptom.id)}
                    mb={2}
                  >
                    <HStack
                      alignItems="center"
                      space={2}
                      px={4}
                      py={3}
                      rounded="xl"
                      bg={selectedSymptoms.includes(symptom.id) ? colors.primary : colors.border}
                      borderWidth={selectedSymptoms.includes(symptom.id) ? 2 : 0}
                      borderColor={colors.foreground}
                    >
                      <MaterialCommunityIcons
                        name={symptom.icon as any}
                        size={18}
                        color={selectedSymptoms.includes(symptom.id) ? colors.card : colors.primary}
                      />
                      <Text
                        fontSize="sm"
                        fontWeight="600"
                        color={selectedSymptoms.includes(symptom.id) ? colors.card : colors.foreground}
                      >
                        {symptom.label}
                      </Text>
                    </HStack>
                  </Pressable>
                ))}
              </HStack>

              {selectedSymptoms.length === 0 && (
                <Text fontSize="xs" color={colors.mutedForeground} textAlign="center" mt={4} fontStyle="italic">
                  No symptoms selected - that's great! 🌟
                </Text>
              )}
            </Box>

            {/* Movement */}
            <Box bg={colors.card} p={6} rounded="3xl" shadow={2}>
              <HStack justifyContent="space-between" alignItems="center" mb={4}>
                <HStack alignItems="center" space={2}>
                  <MaterialCommunityIcons name="run" size={24} color={colors.sage} />
                  <Text fontSize="lg" fontWeight="800" color={colors.darkText}>
                    Movement
                  </Text>
                </HStack>
                <Text fontSize="2xl" fontWeight="900" color={colors.sage}>
                  {movement}%
                </Text>
              </HStack>
              
              <Slider 
                value={movement} 
                onChange={v => setMovement(Math.round(v))}
                minValue={0} 
                maxValue={100} 
                step={5}
              >
                <Slider.Track bg={colors.beigeTrack} h={6} rounded="full">
                  <Slider.FilledTrack bg={colors.sage} rounded="full" />
                </Slider.Track>
                <Slider.Thumb bg={colors.card} size={8} shadow={3} borderWidth={3} borderColor={colors.sage} />
              </Slider>
              
              <Text fontSize="xs" color={colors.mutedText} mt={2}>
                How active were you today?
              </Text>
            </Box>

            {/* Nutrition */}
            <Box bg={colors.card} p={6} rounded="3xl" shadow={2}>
              <HStack justifyContent="space-between" alignItems="center" mb={4}>
                <HStack alignItems="center" space={2}>
                  <MaterialCommunityIcons name="food-apple" size={24} color={colors.darkButter} />
                  <Text fontSize="lg" fontWeight="800" color={colors.darkText}>
                    Nutrition
                  </Text>
                </HStack>
                <Text fontSize="2xl" fontWeight="900" color={colors.darkButter}>
                  {nutrition}%
                </Text>
              </HStack>
              
              <Slider 
                value={nutrition} 
                onChange={v => setNutrition(Math.round(v))}
                minValue={0} 
                maxValue={100} 
                step={5}
              >
                <Slider.Track bg={colors.beigeTrack} h={6} rounded="full">
                  <Slider.FilledTrack bg={colors.butter} rounded="full" />
                </Slider.Track>
                <Slider.Thumb bg={colors.card} size={8} shadow={3} borderWidth={3} borderColor={colors.butter} />
              </Slider>
              
              <Text fontSize="xs" color={colors.mutedText} mt={2}>
                How well did you nourish yourself?
              </Text>
            </Box>

            {/* Save Button */}
            <Button
              size="lg"
              rounded="2xl"
              bg={colors.darkText}
              _pressed={{ opacity: 0.8 }}
              h={16}
              mt={2}
              shadow={3}
              onPress={handleSave}
            >
              <Text fontSize="md" fontWeight="800" color={colors.card} letterSpacing="1">
                SAVE REFLECTION
              </Text>
            </Button>

            <Box h={8} />
          </VStack>
        </ScrollView>
      </SafeAreaView>
    </>
  );
}