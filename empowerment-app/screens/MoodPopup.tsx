import React from 'react';
import {
  Modal,
  Box,
  VStack,
  Text,
  Center,
  Pressable,
  HStack,
} from 'native-base';
import { Dimensions } from 'react-native';

const { width } = Dimensions.get('window');
import { colors } from '../theme/colors';

const MOODS = [
  { label: 'Awesome', color: '#F9E897' },
  { label: 'Good', color: '#D4B832' },
  { label: 'Okay', color: '#8BA888' },
  { label: 'Bad', color: '#C4A57B' },
  { label: 'Terrible', color: '#E8A5A5' },
];

type MoodPopupProps = {
  isOpen: boolean;
  onComplete: (mood: string) => void;
};

export default function MoodPopup({
  isOpen,
  onComplete,
}: MoodPopupProps) {
  const [activeIdx, setActiveIdx] = React.useState(2);
  const currentMood = MOODS[activeIdx];

  return (
    <Modal isOpen={isOpen} animationPreset="slide">
      <Box flex={1} bg={colors.background} px={6} justifyContent="center">
        <VStack space={8} alignItems="center">

          <VStack alignItems="center" space={1}>
            <Text fontSize="2xl" fontWeight="700" color={colors.foreground}>
              How are you feeling?
            </Text>
            <Text fontSize="sm" color={colors.mutedForeground}>
              Tap to track your mood
            </Text>
          </VStack>

          <Center w={width} h={280}>
            <Box
              position="absolute"
              w={40}
              h={40}
              rounded="full"
              bg={currentMood.color}
              opacity={0.25}
            />

            <Box w={160} h={220} alignItems="center">
              <Box
                w={120}
                h={140}
                borderWidth={1}
                borderColor={colors.foreground}
                style={{
                  borderTopLeftRadius: 999,
                  borderTopRightRadius: 999,
                  borderBottomLeftRadius: 60,
                  borderBottomRightRadius: 60,
                }}
              />

              <HStack space={10} mt={-1}>
                <Box w="1px" h={40} bg={colors.foreground} opacity={0.6} />
                <Box w="1px" h={40} bg={colors.foreground} opacity={0.6} />
              </HStack>

              <VStack position="absolute" top="30%" alignItems="center">
                <Text
                  fontSize="3xl"
                  fontWeight="200"
                  letterSpacing={2}
                  color={colors.foreground}
                >
                  {currentMood.label.toUpperCase()}
                </Text>
              </VStack>
            </Box>
          </Center>

          <HStack space={4}>
            {MOODS.map((mood, i) => (
              <Pressable key={i} onPress={() => setActiveIdx(i)}>
                <Box
                  w={i === activeIdx ? 6 : 3}
                  h={3}
                  rounded="full"
                  bg={i === activeIdx ? mood.color : '#00000022'}
                />
              </Pressable>
            ))}
          </HStack>

          <Pressable onPress={() => onComplete(currentMood.label)}>
            {({ isPressed }) => (
              <Box
                w="100%"
                bg={colors.foreground}
                p={4}
                rounded="2xl"
                opacity={isPressed ? 0.85 : 1}
                style={{ transform: [{ scale: isPressed ? 0.98 : 1 }] }}
              >
                <Center>
                  <Text color="white" fontWeight="600">
                    I feel {currentMood.label.toLowerCase()}
                  </Text>
                </Center>
              </Box>
            )}
          </Pressable>

          <Pressable onPress={() => onComplete('skip')}>
            <Text fontSize="xs" color={colors.mutedForeground}>
              Skip logging today
            </Text>
          </Pressable>

        </VStack>
      </Box>
    </Modal>
  );
}
