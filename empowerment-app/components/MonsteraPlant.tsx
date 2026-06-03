/**
 * Monstera Plant Visualization
 * Grows from small sprout to full Monstera based on score (0-100)
 * Inspired by hand-drawn botanical illustrations
 */
import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Path, G, Ellipse } from 'react-native-svg';
import { colors } from '../theme/colors';

interface MonsteraPlantProps {
  score: number; // 0-100
  size?: number;
}

export const MonsteraPlant: React.FC<MonsteraPlantProps> = ({ 
  score, 
  size = 200 
}) => {
  // Calculate growth parameters based on score
  const normalizedScore = Math.max(0, Math.min(100, score));
  
  // Height scales from 30% to 100% of container
  const plantHeight = 30 + (normalizedScore / 100) * 70;
  const stemHeight = size * (plantHeight / 100);
  
  // Number of leaves increases with score
  const numLeaves = Math.floor(2 + (normalizedScore / 100) * 5); // 2-7 leaves
  
  // Leaf size increases with score
  const leafSize = 15 + (normalizedScore / 100) * 35; // 15-50
  
  // Stem thickness increases with score
  const stemWidth = 2 + (normalizedScore / 100) * 4; // 2-6
  
  const centerX = size / 2;
  const baseY = size * 0.9;
  const topY = baseY - stemHeight;

  const generateLeaves = () => {
    const leaves: JSX.Element[] = [];
    if (numLeaves === 0) return leaves;
    
    const leafSpacing = stemHeight / (numLeaves + 1);
    
    for (let i = 0; i < numLeaves; i++) {
      const leafY = baseY - (i + 1) * leafSpacing;
      const leafOffset = (i % 2 === 0 ? -1 : 1) * (leafSize * 0.7);
      const leafX = centerX + leafOffset;
      
      // Create Monstera-style leaf with fenestrations (holes)
      const leafPath = createMonsteraLeaf(leafX, leafY, leafSize, i % 2 === 0, i);
      leaves.push(leafPath);
    }
    
    return leaves;
  };

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Main stem */}
        <Path
          d={`M ${centerX} ${baseY} L ${centerX} ${topY}`}
          stroke={colors.forestGreen}
          strokeWidth={stemWidth}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        
        {/* Leaves */}
        <G>
          {generateLeaves()}
        </G>
      </Svg>
    </View>
  );
};

// Create a Monstera leaf with characteristic fenestrations
const createMonsteraLeaf = (x: number, y: number, size: number, leftSide: boolean, index: number): JSX.Element => {
  const leafWidth = size;
  const leafHeight = size * 1.3;
  
  // Vary leaf size slightly for natural look
  const sizeVariation = 0.8 + (index % 3) * 0.1;
  const adjustedWidth = leafWidth * sizeVariation;
  const adjustedHeight = leafHeight * sizeVariation;
  
  // Base leaf shape - Monstera style with deep lobes
  const leafPath = leftSide
    ? `M ${x} ${y} 
       Q ${x - adjustedWidth * 0.25} ${y - adjustedHeight * 0.15} ${x - adjustedWidth * 0.45} ${y - adjustedHeight * 0.35}
       Q ${x - adjustedWidth * 0.65} ${y - adjustedHeight * 0.55} ${x - adjustedWidth * 0.55} ${y - adjustedHeight * 0.75}
       Q ${x - adjustedWidth * 0.35} ${y - adjustedHeight * 0.95} ${x - adjustedWidth * 0.15} ${y - adjustedHeight * 0.85}
       Q ${x} ${y - adjustedHeight * 0.65} ${x} ${y - adjustedHeight * 0.45
       } Q ${x} ${y - adjustedHeight * 0.25} ${x} ${y} Z`
    : `M ${x} ${y} 
       Q ${x + adjustedWidth * 0.25} ${y - adjustedHeight * 0.15} ${x + adjustedWidth * 0.45} ${y - adjustedHeight * 0.35}
       Q ${x + adjustedWidth * 0.65} ${y - adjustedHeight * 0.55} ${x + adjustedWidth * 0.55} ${y - adjustedHeight * 0.75}
       Q ${x + adjustedWidth * 0.35} ${y - adjustedHeight * 0.95} ${x + adjustedWidth * 0.15} ${y - adjustedHeight * 0.85}
       Q ${x} ${y - adjustedHeight * 0.65} ${x} ${y - adjustedHeight * 0.45
       } Q ${x} ${y - adjustedHeight * 0.25} ${x} ${y} Z`;

  // Create fenestrations (holes) - characteristic of Monstera
  const fenestrations: JSX.Element[] = [];
  if (size > 25) {
    // Add 1-4 holes depending on leaf size
    const numHoles = Math.min(4, Math.floor(size / 12));
    for (let i = 0; i < numHoles; i++) {
      const holeX = x + (leftSide ? -1 : 1) * (adjustedWidth * 0.25) * (i + 1) / (numHoles + 1);
      const holeY = y - adjustedHeight * (0.35 + (i * 0.15));
      const holeSize = size * 0.1;
      
      fenestrations.push(
        <Ellipse
          key={`hole-${i}`}
          cx={holeX}
          cy={holeY}
          rx={holeSize}
          ry={holeSize * 1.3}
          fill={colors.background}
          opacity={0.95}
        />
      );
    }
  }

  return (
    <G key={`leaf-${x}-${y}-${index}`}>
      <Path
        d={leafPath}
        fill={colors.forestGreen}
        opacity={0.9 - (index * 0.05)}
        stroke={colors.forestGreen}
        strokeWidth={1.5}
      />
      {/* Leaf veins - main vein */}
      <Path
        d={leftSide
          ? `M ${x} ${y} Q ${x - adjustedWidth * 0.15} ${y - adjustedHeight * 0.4} ${x - adjustedWidth * 0.3} ${y - adjustedHeight * 0.7}`
          : `M ${x} ${y} Q ${x + adjustedWidth * 0.15} ${y - adjustedHeight * 0.4} ${x + adjustedWidth * 0.3} ${y - adjustedHeight * 0.7}`}
        stroke={colors.sage}
        strokeWidth={1}
        fill="none"
        opacity={0.7}
      />
      {/* Side veins */}
      {[0.3, 0.5, 0.7].map((pos, i) => (
        <Path
          key={`vein-${i}`}
          d={leftSide
            ? `M ${x} ${y - adjustedHeight * pos} Q ${x - adjustedWidth * 0.2} ${y - adjustedHeight * (pos + 0.1)} ${x - adjustedWidth * 0.35} ${y - adjustedHeight * pos}`
            : `M ${x} ${y - adjustedHeight * pos} Q ${x + adjustedWidth * 0.2} ${y - adjustedHeight * (pos + 0.1)} ${x + adjustedWidth * 0.35} ${y - adjustedHeight * pos}`}
          stroke={colors.sage}
          strokeWidth={0.5}
          fill="none"
          opacity={0.5}
        />
      ))}
      {fenestrations}
    </G>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
