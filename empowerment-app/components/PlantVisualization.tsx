/**
 * Plant Visualization - Beautiful 2D Botanical Illustration
 * Inspired by vintage botanical illustrations
 */
import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Path, Circle, Ellipse, G } from 'react-native-svg';
import { colors } from '../theme/colors';

interface PlantVisualizationProps {
  growthStage: 'seed' | 'sprout' | 'growing' | 'mature' | 'bloom';
  size?: number;
}

export const PlantVisualization: React.FC<PlantVisualizationProps> = ({ 
  growthStage, 
  size = 200 
}) => {
  const getPlantComponents = () => {
    switch (growthStage) {
      case 'seed':
        return <SeedPlant size={size} />;
      case 'sprout':
        return <SproutPlant size={size} />;
      case 'growing':
        return <GrowingPlant size={size} />;
      case 'mature':
        return <MaturePlant size={size} />;
      case 'bloom':
        return <BloomPlant size={size} />;
      default:
        return <SeedPlant size={size} />;
    }
  };

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size} viewBox="0 0 200 200">
        {getPlantComponents()}
      </Svg>
    </View>
  );
};

// Seed stage - small sprout
const SeedPlant = ({ size }: { size: number }) => (
  <G>
    {/* Small stem */}
    <Path
      d="M 100 180 Q 100 160 100 140"
      stroke={colors.forestGreen}
      strokeWidth="3"
      fill="none"
      strokeLinecap="round"
    />
    {/* Tiny leaves */}
    <Ellipse
      cx="90"
      cy="150"
      rx="8"
      ry="12"
      fill={colors.sage}
      opacity={0.7}
    />
    <Ellipse
      cx="110"
      cy="145"
      rx="8"
      ry="12"
      fill={colors.sage}
      opacity={0.7}
    />
  </G>
);

// Sprout stage - small plant with a few leaves
const SproutPlant = ({ size }: { size: number }) => (
  <G>
    {/* Stem */}
    <Path
      d="M 100 180 Q 100 140 100 100"
      stroke={colors.forestGreen}
      strokeWidth="4"
      fill="none"
      strokeLinecap="round"
    />
    {/* Leaves */}
    <Path
      d="M 100 120 Q 80 110 70 120 Q 80 130 100 120"
      fill={colors.sage}
      opacity={0.8}
    />
    <Path
      d="M 100 120 Q 120 110 130 120 Q 120 130 100 120"
      fill={colors.sageLight}
      opacity={0.8}
    />
    <Path
      d="M 100 100 Q 85 90 75 100 Q 85 110 100 100"
      fill={colors.sage}
      opacity={0.9}
    />
  </G>
);

// Growing stage - more leaves, taller
const GrowingPlant = ({ size }: { size: number }) => (
  <G>
    {/* Main stem */}
    <Path
      d="M 100 180 Q 100 120 100 60"
      stroke={colors.forestGreen}
      strokeWidth="5"
      fill="none"
      strokeLinecap="round"
    />
    {/* Lower leaves */}
    <Path
      d="M 100 140 Q 75 130 60 140 Q 75 150 100 140"
      fill={colors.sage}
      opacity={0.85}
    />
    <Path
      d="M 100 140 Q 125 130 140 140 Q 125 150 100 140"
      fill={colors.sageLight}
      opacity={0.85}
    />
    {/* Middle leaves */}
    <Path
      d="M 100 100 Q 80 90 65 100 Q 80 110 100 100"
      fill={colors.forestGreen}
      opacity={0.9}
    />
    <Path
      d="M 100 100 Q 120 90 135 100 Q 120 110 100 100"
      fill={colors.sage}
      opacity={0.9}
    />
    {/* Top leaves */}
    <Path
      d="M 100 70 Q 90 60 85 70 Q 90 80 100 70"
      fill={colors.sageLight}
      opacity={0.95}
    />
    <Path
      d="M 100 70 Q 110 60 115 70 Q 110 80 100 70"
      fill={colors.sage}
      opacity={0.95}
    />
  </G>
);

// Mature stage - full plant with many leaves
const MaturePlant = ({ size }: { size: number }) => (
  <G>
    {/* Main stem */}
    <Path
      d="M 100 180 Q 100 100 100 40"
      stroke={colors.forestGreen}
      strokeWidth="6"
      fill="none"
      strokeLinecap="round"
    />
    {/* Branch stems */}
    <Path
      d="M 100 120 Q 80 110 70 120"
      stroke={colors.forestGreen}
      strokeWidth="3"
      fill="none"
    />
    <Path
      d="M 100 100 Q 120 90 130 100"
      stroke={colors.forestGreen}
      strokeWidth="3"
      fill="none"
    />
    {/* Large lower leaves */}
    <Path
      d="M 100 150 Q 70 140 50 150 Q 70 160 100 150"
      fill={colors.sage}
      opacity={0.9}
    />
    <Path
      d="M 100 150 Q 130 140 150 150 Q 130 160 100 150"
      fill={colors.sageLight}
      opacity={0.9}
    />
    {/* Middle leaves */}
    <Path
      d="M 100 120 Q 75 110 60 120 Q 75 130 100 120"
      fill={colors.forestGreen}
      opacity={0.95}
    />
    <Path
      d="M 100 120 Q 125 110 140 120 Q 125 130 100 120"
      fill={colors.sage}
      opacity={0.95}
    />
    {/* Upper leaves */}
    <Path
      d="M 100 80 Q 85 70 75 80 Q 85 90 100 80"
      fill={colors.sageLight}
      opacity={1}
    />
    <Path
      d="M 100 80 Q 115 70 125 80 Q 115 90 100 80"
      fill={colors.sage}
      opacity={1}
    />
    {/* Top leaves */}
    <Path
      d="M 100 50 Q 95 40 90 50 Q 95 60 100 50"
      fill={colors.forestGreen}
      opacity={1}
    />
    <Path
      d="M 100 50 Q 105 40 110 50 Q 105 60 100 50"
      fill={colors.sageLight}
      opacity={1}
    />
  </G>
);

// Bloom stage - full plant with flowers
const BloomPlant = ({ size }: { size: number }) => (
  <G>
    {/* Main stem */}
    <Path
      d="M 100 180 Q 100 90 100 30"
      stroke={colors.forestGreen}
      strokeWidth="7"
      fill="none"
      strokeLinecap="round"
    />
    {/* Branch stems */}
    <Path
      d="M 100 110 Q 75 100 60 110"
      stroke={colors.forestGreen}
      strokeWidth="4"
      fill="none"
    />
    <Path
      d="M 100 90 Q 125 80 140 90"
      stroke={colors.forestGreen}
      strokeWidth="4"
      fill="none"
    />
    <Path
      d="M 100 60 Q 90 50 85 60"
      stroke={colors.forestGreen}
      strokeWidth="3"
      fill="none"
    />
    {/* Large lower leaves */}
    <Path
      d="M 100 160 Q 65 150 40 160 Q 65 170 100 160"
      fill={colors.sage}
      opacity={0.9}
    />
    <Path
      d="M 100 160 Q 135 150 160 160 Q 135 170 100 160"
      fill={colors.sageLight}
      opacity={0.9}
    />
    {/* Middle leaves */}
    <Path
      d="M 100 120 Q 70 110 50 120 Q 70 130 100 120"
      fill={colors.forestGreen}
      opacity={0.95}
    />
    <Path
      d="M 100 120 Q 130 110 150 120 Q 130 130 100 120"
      fill={colors.sage}
      opacity={0.95}
    />
    {/* Upper leaves */}
    <Path
      d="M 100 80 Q 80 70 65 80 Q 80 90 100 80"
      fill={colors.sageLight}
      opacity={1}
    />
    <Path
      d="M 100 80 Q 120 70 135 80 Q 120 90 100 80"
      fill={colors.sage}
      opacity={1}
    />
    {/* Flowers */}
    <Circle cx="60" cy="110" r="12" fill={colors.dustyPink} opacity={0.9} />
    <Circle cx="60" cy="110" r="8" fill={colors.dustyPinkLight} />
    <Circle cx="140" cy="90" r="12" fill={colors.coral} opacity={0.9} />
    <Circle cx="140" cy="90" r="8" fill={colors.sunflower} />
    <Circle cx="85" cy="60" r="10" fill={colors.dustyPink} opacity={0.9} />
    <Circle cx="85" cy="60" r="6" fill={colors.dustyPinkLight} />
    {/* Top flower */}
    <Circle cx="100" cy="30" r="14" fill={colors.sunflower} opacity={0.95} />
    <Circle cx="100" cy="30" r="10" fill={colors.coral} opacity={0.8} />
    <Circle cx="100" cy="30" r="6" fill={colors.terracotta} />
  </G>
);

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
