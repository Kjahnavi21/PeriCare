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
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuthFetch } from '../hooks/useAuthFetch';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { SmoothTransition } from '../components/SmoothTransition';
import { BotanicalAnimation } from '../components/BotanicalAnimation';
import { BotanicalBackground } from '../components/BotanicalBackground';
import { LargeFlowerDecoration } from '../components/LargeFlowerDecoration';
import * as Haptics from 'expo-haptics';
import { Animated } from 'react-native';

interface MonthlyReport {
  _id: string;
  month: string;
  reportText: string;
  patterns: {
    daysLogged?: number;
    consistencyRate?: number;
    avgEnergy?: string;
    avgMovement?: number;
    avgNutrition?: number;
    phaseAverages?: Record<string, any>;
    energyTrend?: string;
    firstHalfEnergy?: string;
    secondHalfEnergy?: string;
  };
  generatedAt: string;
}

// Simple bar chart component
const BarChart = ({ value, max, label, color }: { value: number; max: number; label: string; color: string }) => {
  const percentage = Math.min((value / max) * 100, 100);
  return (
    <VStack space={1} flex={1}>
      <Text fontSize="xs" color={colors.mutedText} mb={1}>
        {label}
      </Text>
      <Box h={8} bg={colors.border} rounded="full" overflow="hidden" position="relative">
        <Box
          h="100%"
          w={`${percentage}%`}
          bg={color}
          rounded="full"
          position="absolute"
          left={0}
        />
        <Center h="100%" position="absolute" left={0} right={0}>
          <Text fontSize="xs" fontWeight="700" color={colors.darkText}>
            {value}
          </Text>
        </Center>
      </Box>
    </VStack>
  );
};

interface Insight {
  insight: string;
  average?: number;
  trend?: string;
  phase?: string;
  cycleDay?: number;
  topSymptoms?: string[];
}

export default function InsightsScreen() {
  const { authFetch } = useAuthFetch();
  const [reports, setReports] = useState<MonthlyReport[]>([]);
  const [selectedReport, setSelectedReport] = useState<MonthlyReport | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [insights, setInsights] = useState<{
    movement: Insight | null;
    nutrition: Insight | null;
    cycle: Insight | null;
    symptoms: Insight | null;
  }>({
    movement: null,
    nutrition: null,
    cycle: null,
    symptoms: null
  });
  const [loadingInsights, setLoadingInsights] = useState(true);

  useEffect(() => {
    loadReports();
    loadInsights();
  }, []);

  const loadReports = async () => {
    try {
      const res = await authFetch('/api/reports');
      if (res.ok) {
        const json = await res.json();
        setReports(json?.data || []);
      }
    } catch (_) {}
    setLoading(false);
  };

  const loadInsights = async () => {
    try {
      const [movementRes, nutritionRes, cycleRes, symptomsRes] = await Promise.all([
        authFetch('/api/insights/movement'),
        authFetch('/api/insights/nutrition'),
        authFetch('/api/insights/cycle'),
        authFetch('/api/insights/symptoms')
      ]);

      const insightsData: any = {};
      if (movementRes.ok) {
        const json = await movementRes.json();
        insightsData.movement = json?.data || null;
      } else {
        console.error('Movement insights error:', movementRes.status, await movementRes.text().catch(() => ''));
      }
      if (nutritionRes.ok) {
        const json = await nutritionRes.json();
        insightsData.nutrition = json?.data || null;
      } else {
        console.error('Nutrition insights error:', nutritionRes.status, await nutritionRes.text().catch(() => ''));
      }
      if (cycleRes.ok) {
        const json = await cycleRes.json();
        insightsData.cycle = json?.data || null;
      } else {
        console.error('Cycle insights error:', cycleRes.status, await cycleRes.text().catch(() => ''));
      }
      if (symptomsRes.ok) {
        const json = await symptomsRes.json();
        insightsData.symptoms = json?.data || null;
      } else {
        console.error('Symptoms insights error:', symptomsRes.status, await symptomsRes.text().catch(() => ''));
      }

      setInsights(insightsData);
    } catch (error: any) {
      console.error('Error loading insights:', error);
    }
    setLoadingInsights(false);
  };

  const handleGenerateReport = async () => {
    setIsGenerating(true);
    try {
      const res = await authFetch('/api/reports/generate', { method: 'POST' });
      if (res.ok) {
        await loadReports();
      }
    } catch (_) {}
    setIsGenerating(false);
  };

  const formatMonth = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('default', { month: 'long', year: 'numeric' });
  };

  // If viewing a specific report
  if (selectedReport) {
    const patterns = selectedReport.patterns || {};
    const phaseAverages = patterns.phaseAverages || {};

    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <ScrollView>
          <VStack space={6} px={5} py={6}>
            {/* Back Button */}
            <Pressable onPress={() => setSelectedReport(null)}>
              <HStack alignItems="center" space={2}>
                <MaterialCommunityIcons name="arrow-left" size={24} color={colors.primary} />
                <Text fontSize="md" fontWeight="600" color={colors.primary}>
                  Back
                </Text>
              </HStack>
            </Pressable>

            {/* Report Header - Bigger with high contrast */}
            <Box 
              bg={colors.softParchment + 'F0'} 
              rounded="3xl" 
              p={6} 
              shadow={4} 
              borderWidth={2} 
              borderColor={colors.deepForest + '30'}
            >
              <VStack space={4}>
                <Text fontSize="sm" color={colors.eveningPlum} fontWeight="700" letterSpacing="1.5" style={{ fontFamily: fonts.body }}>
                  MONTHLY REPORT
                </Text>
                <Text fontSize="4xl" fontWeight="800" color={colors.deepForest} style={{ fontFamily: fonts.heading }}>
                  {formatMonth(selectedReport.month)}
                </Text>
                
                {/* Quick Stats Grid - Bigger with high contrast */}
                <HStack space={3} mt={2}>
                  <Box bg={colors.dustyRose + '30'} rounded="xl" p={4} flex={1} borderWidth={1.5} borderColor={colors.dustyRose + '50'}>
                    <Text fontSize="3xl" fontWeight="800" color={colors.deepForest} style={{ fontFamily: fonts.heading }}>
                      {patterns.daysLogged || 0}
                    </Text>
                    <Text fontSize="sm" color={colors.eveningPlum} mt={1} fontWeight="600" style={{ fontFamily: fonts.body }}>
                      Days Logged
                    </Text>
                  </Box>
                  <Box bg={colors.sunKissedOchre + '30'} rounded="xl" p={4} flex={1} borderWidth={1.5} borderColor={colors.sunKissedOchre + '50'}>
                    <Text fontSize="3xl" fontWeight="800" color={colors.deepForest} style={{ fontFamily: fonts.heading }}>
                      {patterns.consistencyRate || 0}%
                    </Text>
                    <Text fontSize="sm" color={colors.eveningPlum} mt={1} fontWeight="600" style={{ fontFamily: fonts.body }}>
                      Consistency
                    </Text>
                  </Box>
                </HStack>
              </VStack>
            </Box>

            {/* Visual Stats Charts - LIGHTER BACKGROUND, HIGH CONTRAST */}
            <Box 
              bg={colors.orangePastel + 'F5'} 
              rounded="2xl" 
              p={5} 
              shadow={3} 
              borderWidth={1.5} 
              borderColor={colors.peach + '50'}
            >
              <Text fontSize="lg" fontWeight="700" color={colors.foreground} mb={4} style={{ fontFamily: fonts.heading }}>
                Your Averages
              </Text>
              <VStack space={4}>
                <BarChart
                  value={parseFloat(patterns.avgEnergy || '0')}
                  max={5}
                  label="Energy"
                  color={colors.chart2}
                />
                <BarChart
                  value={patterns.avgMovement || 0}
                  max={100}
                  label="Movement"
                  color={colors.accent}
                />
                <BarChart
                  value={patterns.avgNutrition || 0}
                  max={100}
                  label="Nutrition"
                  color={colors.success}
                />
              </VStack>
            </Box>

            {/* Phase-Based Patterns */}
            {Object.keys(phaseAverages).length > 0 && (
              <Box bg={colors.card} rounded="2xl" p={5} shadow={1} borderWidth={1} borderColor={colors.border}>
                <Text fontSize="md" fontWeight="700" color={colors.darkText} mb={4}>
                  Patterns by Cycle Phase
                </Text>
                <VStack space={3}>
                  {Object.entries(phaseAverages).map(([phase, data]: [string, any]) => (
                    <Box key={phase} bg={colors.border} p={4} rounded="xl">
                      <HStack justifyContent="space-between" alignItems="center" mb={2}>
                        <Text fontSize="sm" fontWeight="700" color={colors.darkText} textTransform="capitalize">
                          {phase} Phase
                        </Text>
                        <Text fontSize="xs" color={colors.mutedText}>
                          {data.days} days
                        </Text>
                      </HStack>
                      <HStack space={3} mt={2}>
                        <VStack flex={1}>
                          <Text fontSize="xs" color={colors.mutedText}>Energy</Text>
                          <Text fontSize="lg" fontWeight="700" color={colors.darkText}>
                            {data.energy}/5
                          </Text>
                        </VStack>
                        <VStack flex={1}>
                          <Text fontSize="xs" color={colors.mutedText}>Movement</Text>
                          <Text fontSize="lg" fontWeight="700" color={colors.darkText}>
                            {data.movement}%
                          </Text>
                        </VStack>
                        <VStack flex={1}>
                          <Text fontSize="xs" color={colors.mutedText}>Nutrition</Text>
                          <Text fontSize="lg" fontWeight="700" color={colors.darkText}>
                            {data.nutrition}%
                          </Text>
                        </VStack>
                      </HStack>
                    </Box>
                  ))}
                </VStack>
              </Box>
            )}

            {/* Energy Trend */}
            {patterns.energyTrend && (
              <Box bg={colors.card} rounded="2xl" p={5} shadow={1} borderWidth={1} borderColor={colors.border}>
                <HStack alignItems="center" space={2} mb={3}>
                  <MaterialCommunityIcons 
                    name={patterns.energyTrend === 'improving' ? 'trending-up' : patterns.energyTrend === 'declining' ? 'trending-down' : 'trending-neutral'} 
                    size={24} 
                    color={patterns.energyTrend === 'improving' ? colors.success : patterns.energyTrend === 'declining' ? colors.accent : colors.mutedText} 
                  />
                  <Text fontSize="md" fontWeight="700" color={colors.darkText}>
                    Energy Trend
                  </Text>
                </HStack>
                <HStack justifyContent="space-between" alignItems="center">
                  <VStack>
                    <Text fontSize="xs" color={colors.mutedText}>First Half</Text>
                    <Text fontSize="lg" fontWeight="700" color={colors.darkText}>
                      {patterns.firstHalfEnergy || '0'}/5
                    </Text>
                  </VStack>
                  <MaterialCommunityIcons name="arrow-right" size={20} color={colors.mutedText} />
                  <VStack>
                    <Text fontSize="xs" color={colors.mutedText}>Second Half</Text>
                    <Text fontSize="lg" fontWeight="700" color={colors.darkText}>
                      {patterns.secondHalfEnergy || '0'}/5
                    </Text>
                  </VStack>
                </HStack>
                <Text fontSize="xs" color={colors.mutedText} mt={2} textTransform="capitalize">
                  {patterns.energyTrend} throughout the month
                </Text>
              </Box>
            )}

            {/* AI Reflection - Concise - Bigger with high contrast */}
            <Box 
              bg={colors.softParchment + 'E0'} 
              rounded="2xl" 
              p={5} 
              shadow={3} 
              borderWidth={1.5} 
              borderColor={colors.dustyRose + '40'}
              style={{ opacity: 0.95 }}
            >
              <HStack alignItems="center" space={3} mb={3}>
                <MaterialCommunityIcons name="auto-fix" size={28} color={colors.dustyRose} />
                <Text fontSize="lg" fontWeight="700" color={colors.deepForest} style={{ fontFamily: fonts.heading }}>
                  Reflection from Lily
                </Text>
              </HStack>
              <Text fontSize="md" color={colors.deepForest} lineHeight={24} style={{ fontFamily: fonts.body }}>
                {selectedReport.reportText}
              </Text>
            </Box>

            <Box h={4} />
          </VStack>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Main Insights List View
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Maximalist Botanical Background */}
      <BotanicalBackground variant="insights" opacity={0.15} />
      <LargeFlowerDecoration type="lotus" size={420} position="top-left" opacity={0.18} />
      <LargeFlowerDecoration type="lily" size={380} position="bottom-right" opacity={0.15} />
      <LargeFlowerDecoration type="pansy" size={350} position="top-right" opacity={0.12} />
      <ScrollView>
        <VStack space={6} px={5} py={6}>
          {/* Header - Bigger and more prominent */}
          <Box
            bg={colors.softParchment + 'E8'}
            rounded="2xl"
            p={5}
            shadow={3}
            borderWidth={1}
            borderColor={colors.deepForest + '20'}
          >
            <VStack space={2}>
              <Text fontSize="xs" fontWeight="800" color={colors.eveningPlum} letterSpacing="1.5">
                MONTHLY INSIGHTS
              </Text>
              <Text fontSize="4xl" fontWeight="800" color={colors.deepForest} style={{ fontFamily: fonts.heading }}>
                Your Reports
              </Text>
              <Text fontSize="md" color={colors.eveningPlum} style={{ fontFamily: fonts.body }}>
                Pattern-based observations to understand and treat your symptoms better
              </Text>
            </VStack>
          </Box>

          {/* Pattern Boxes - 4 Boxes Grid */}
          {loadingInsights ? (
            <Center py={8}>
              <Spinner size="lg" color={colors.sage} />
            </Center>
          ) : (
            <VStack space={4}>
              <Text fontSize="xl" fontWeight="700" color={colors.deepForest} style={{ fontFamily: fonts.heading }}>
                Pattern Insights
              </Text>
              
              {/* 2x2 Grid Layout - Translucent with high contrast */}
              <VStack space={3}>
                {/* Row 1 */}
                <HStack space={3}>
                  {/* Movement Pattern Box - Translucent with Dusty Rose */}
                  <Box 
                    flex={1} 
                    bg={colors.softParchment + 'D0'} 
                    rounded="2xl" 
                    p={5} 
                    shadow={3} 
                    borderWidth={2.5} 
                    borderColor={colors.dustyRose}
                    style={{ opacity: 0.95 }}
                  >
                    <VStack space={3}>
                      <HStack alignItems="center" space={3}>
                        <Box bg={colors.dustyRose + '30'} p={3} rounded="xl">
                          <MaterialCommunityIcons name="run" size={24} color={colors.dustyRose} />
                        </Box>
                        <Text fontSize="md" fontWeight="700" color={colors.deepForest} flex={1} style={{ fontFamily: fonts.heading }}>
                          Movement
                        </Text>
                      </HStack>
                      {insights.movement ? (
                        <>
                          {insights.movement.average !== undefined && (
                            <Text fontSize="sm" color={colors.eveningPlum} fontWeight="600" style={{ fontFamily: fonts.body }}>
                              {insights.movement.average}% avg
                            </Text>
                          )}
                          <Text fontSize="sm" color={colors.deepForest} lineHeight={20} numberOfLines={4} style={{ fontFamily: fonts.body }}>
                            {insights.movement.insight}
                          </Text>
                        </>
                      ) : (
                        <Text fontSize="sm" color={colors.eveningPlum} style={{ fontFamily: fonts.body }}>
                          Start logging to see patterns
                        </Text>
                      )}
                    </VStack>
                  </Box>

                  {/* Nutrition Pattern Box - Translucent with Muted Sage */}
                  <Box 
                    flex={1} 
                    bg={colors.softParchment + 'D0'} 
                    rounded="2xl" 
                    p={5} 
                    shadow={3} 
                    borderWidth={2.5} 
                    borderColor={colors.mutedSage}
                    style={{ opacity: 0.95 }}
                  >
                    <VStack space={3}>
                      <HStack alignItems="center" space={3}>
                        <Box bg={colors.mutedSage + '30'} p={3} rounded="xl">
                          <MaterialCommunityIcons name="food" size={24} color={colors.mutedSage} />
                        </Box>
                        <Text fontSize="md" fontWeight="700" color={colors.deepForest} flex={1} style={{ fontFamily: fonts.heading }}>
                          Nutrition
                        </Text>
                      </HStack>
                      {insights.nutrition ? (
                        <>
                          {insights.nutrition.average !== undefined && (
                            <Text fontSize="sm" color={colors.eveningPlum} fontWeight="600" style={{ fontFamily: fonts.body }}>
                              {insights.nutrition.average}% avg
                            </Text>
                          )}
                          <Text fontSize="sm" color={colors.deepForest} lineHeight={20} numberOfLines={4} style={{ fontFamily: fonts.body }}>
                            {insights.nutrition.insight}
                          </Text>
                        </>
                      ) : (
                        <Text fontSize="sm" color={colors.eveningPlum} style={{ fontFamily: fonts.body }}>
                          Start logging to see patterns
                        </Text>
                      )}
                    </VStack>
                  </Box>
                </HStack>

                {/* Row 2 */}
                <HStack space={3}>
                  {/* Cycle Pattern Box - Translucent with Sun-Kissed Ochre */}
                  <Box 
                    flex={1} 
                    bg={colors.softParchment + 'D0'} 
                    rounded="2xl" 
                    p={5} 
                    shadow={3} 
                    borderWidth={2.5} 
                    borderColor={colors.sunKissedOchre}
                    style={{ opacity: 0.95 }}
                  >
                    <VStack space={3}>
                      <HStack alignItems="center" space={3}>
                        <Box bg={colors.sunKissedOchre + '30'} p={3} rounded="xl">
                          <MaterialCommunityIcons name="calendar-heart" size={24} color={colors.sunKissedOchre} />
                        </Box>
                        <Text fontSize="md" fontWeight="700" color={colors.deepForest} flex={1} style={{ fontFamily: fonts.heading }}>
                          Cycle
                        </Text>
                      </HStack>
                      {insights.cycle ? (
                        <>
                          {insights.cycle.phase && (
                            <Text fontSize="sm" color={colors.eveningPlum} textTransform="capitalize" fontWeight="600" style={{ fontFamily: fonts.body }}>
                              {insights.cycle.phase} • Day {insights.cycle.cycleDay}
                            </Text>
                          )}
                          <Text fontSize="sm" color={colors.deepForest} lineHeight={20} numberOfLines={4} style={{ fontFamily: fonts.body }}>
                            {insights.cycle.insight}
                          </Text>
                        </>
                      ) : (
                        <Box bg={colors.eveningPlum + '20'} rounded="xl" px={4} py={3} alignSelf="flex-start">
                          <Text fontSize="sm" fontWeight="600" color={colors.deepForest} style={{ fontFamily: fonts.body }}>
                            Log period to see patterns
                          </Text>
                        </Box>
                      )}
                    </VStack>
                  </Box>

                  {/* Symptoms Pattern Box - Translucent with Evening Plum */}
                  <Box 
                    flex={1} 
                    bg={colors.softParchment + 'D0'} 
                    rounded="2xl" 
                    p={5} 
                    shadow={3} 
                    borderWidth={2.5} 
                    borderColor={colors.eveningPlum}
                    style={{ opacity: 0.95 }}
                  >
                    <VStack space={3}>
                      <HStack alignItems="center" space={3}>
                        <Box bg={colors.eveningPlum + '30'} p={3} rounded="xl">
                          <MaterialCommunityIcons name="heart-pulse" size={24} color={colors.eveningPlum} />
                        </Box>
                        <Text fontSize="md" fontWeight="700" color={colors.deepForest} flex={1} style={{ fontFamily: fonts.heading }}>
                          Symptoms
                        </Text>
                      </HStack>
                      {insights.symptoms ? (
                        <>
                          {insights.symptoms.topSymptoms && insights.symptoms.topSymptoms.length > 0 && (
                            <Text fontSize="sm" color={colors.eveningPlum} fontWeight="600" style={{ fontFamily: fonts.body }}>
                              {insights.symptoms.topSymptoms.length} tracked
                            </Text>
                          )}
                          <Text fontSize="sm" color={colors.deepForest} lineHeight={20} numberOfLines={4} style={{ fontFamily: fonts.body }}>
                            {insights.symptoms.insight}
                          </Text>
                        </>
                      ) : (
                        <Text fontSize="sm" color={colors.eveningPlum} style={{ fontFamily: fonts.body }}>
                          Start logging to see patterns
                        </Text>
                      )}
                    </VStack>
                  </Box>
                </HStack>
              </VStack>
            </VStack>
          )}

          {/* Generate Report Button - Glass Effect, Centered */}
          <Box alignItems="center" w="100%" mb={6}>
            <Box
              w="85%"
              bg={colors.pink + '40'}
              borderWidth={1.5}
              borderColor={colors.pink + '60'}
              rounded="full"
              py={3}
              px={8}
              style={{
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 8,
                elevation: 3,
              }}
            >
              <Pressable onPress={handleGenerateReport} disabled={isGenerating} _pressed={{ opacity: 0.8 }} opacity={isGenerating ? 0.6 : 1}>
                <HStack alignItems="center" justifyContent="center" space={2}>
                  {isGenerating ? (
                    <Spinner color={colors.foreground} size="sm" />
                  ) : (
                    <MaterialCommunityIcons name="star-shooting" size={22} color={colors.foreground} />
                  )}
                  <Text fontSize="md" fontWeight="600" color={colors.foreground} style={{ fontFamily: fonts.bodySemiBold }}>
                    {isGenerating ? 'Generating...' : 'Generate This Month\'s Report'}
                  </Text>
                </HStack>
              </Pressable>
            </Box>
          </Box>

          {loading ? (
            <Center py={12}>
              <Spinner size="lg" color={colors.sage} />
            </Center>
          ) : reports.length === 0 ? (
            <Center py={12}>
              <VStack space={4} alignItems="center">
                <Center w={20} h={20} rounded="full" bg={colors.sage + '15'}>
                  <MaterialCommunityIcons name="chart-line" size={40} color={colors.sage} />
                </Center>
                <Text fontSize="lg" fontWeight="600" color={colors.darkText}>
                  No reports yet
                </Text>
                <Text fontSize="sm" color={colors.mutedText} textAlign="center" px={8}>
                  Generate your first monthly reflection!
                </Text>
              </VStack>
            </Center>
          ) : (
            <VStack space={4}>
              <Text fontSize="xl" fontWeight="700" color={colors.deepForest} style={{ fontFamily: fonts.heading }}>
                Past Reports
              </Text>
              {reports.map((report) => {
                const patterns = report.patterns || {};
                return (
                  <Pressable key={report._id} onPress={() => setSelectedReport(report)}>
                    <Box 
                      bg={colors.softParchment + 'E0'} 
                      rounded="2xl" 
                      p={5} 
                      shadow={3} 
                      borderWidth={1.5} 
                      borderColor={colors.deepForest + '30'}
                      style={{ opacity: 0.95 }}
                    >
                      <HStack justifyContent="space-between" alignItems="center" mb={3}>
                        <VStack flex={1}>
                          <Text fontSize="2xl" fontWeight="700" color={colors.deepForest} style={{ fontFamily: fonts.heading }}>
                            {formatMonth(report.month)}
                          </Text>
                          <Text fontSize="sm" color={colors.eveningPlum} mt={1} style={{ fontFamily: fonts.body }}>
                            {patterns.daysLogged || 0} days • {patterns.consistencyRate || 0}% consistency
                          </Text>
                        </VStack>
                        <MaterialCommunityIcons name="chevron-right" size={28} color={colors.dustyRose} />
                      </HStack>

                      {/* Quick Stats - Bigger with high contrast */}
                      <HStack space={3}>
                        <Box bg={colors.dustyRose + '25'} rounded="xl" px={4} py={3} borderWidth={1} borderColor={colors.dustyRose + '40'}>
                          <Text fontSize="sm" color={colors.deepForest} fontWeight="600" style={{ fontFamily: fonts.body }}>
                            Energy {patterns.avgEnergy || '0'}/5
                          </Text>
                        </Box>
                        <Box bg={colors.mutedSage + '25'} rounded="xl" px={4} py={3} borderWidth={1} borderColor={colors.mutedSage + '40'}>
                          <Text fontSize="sm" color={colors.deepForest} fontWeight="600" style={{ fontFamily: fonts.body }}>
                            Movement {patterns.avgMovement || 0}%
                          </Text>
                        </Box>
                        <Box bg={colors.sunKissedOchre + '25'} rounded="xl" px={4} py={3} borderWidth={1} borderColor={colors.sunKissedOchre + '40'}>
                          <Text fontSize="sm" color={colors.deepForest} fontWeight="600" style={{ fontFamily: fonts.body }}>
                            Nutrition {patterns.avgNutrition || 0}%
                          </Text>
                        </Box>
                      </HStack>
                    </Box>
                  </Pressable>
                );
              })}
            </VStack>
          )}

          <Box h={4} />
        </VStack>
      </ScrollView>
    </SafeAreaView>
  );
}
