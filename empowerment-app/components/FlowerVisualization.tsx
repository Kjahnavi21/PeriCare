/**
 * Watercolor Flower Visualization
 * Pink tulip/magnolia-style flowers that grow based on score (0-100)
 * Inspired by watercolor botanical illustrations
 */
import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Path, G, Ellipse, Circle } from 'react-native-svg';
import { colors } from '../theme/colors';

interface FlowerVisualizationProps {
  score: number; // 0-100
  size?: number;
}

export const FlowerVisualization: React.FC<FlowerVisualizationProps> = ({ 
  score, 
  size = 200 
}) => {
  // Calculate growth parameters based on score
  const normalizedScore = Math.max(0, Math.min(100, score || 0));
  
  // Number of flowers increases with score (1-5 flowers)
  const numFlowers = Math.max(1, Math.min(5, Math.floor(1 + (normalizedScore / 100) * 4)));
  
  // Flower size scales from 20% to 100% of base size
  const flowerSize = Math.max(0.2, 0.2 + (normalizedScore / 100) * 0.8);
  const baseFlowerSize = size * 0.15;
  const currentFlowerSize = Math.max(size * 0.03, baseFlowerSize * flowerSize);
  
  // Stem height increases with score
  const stemHeight = Math.max(size * 0.1, size * (0.3 + (normalizedScore / 100) * 0.4));
  
  // Flower openness (0 = closed bud, 1 = fully open)
  const openness = Math.max(0.1, normalizedScore / 100);

  const centerX = size / 2;
  const baseY = size * 0.9;
  const topY = baseY - stemHeight;

  // Flower positions in a tight cluster arrangement (like a bouquet)
  const clusterRadius = currentFlowerSize * 0.4;
  const flowerPositions = [
    { x: centerX, y: topY - currentFlowerSize * 0.4, size: 1.0, angle: 0 }, // Top center - largest
    { x: centerX - clusterRadius * 0.7, y: topY - currentFlowerSize * 0.1, size: 0.7, angle: -30 }, // Left upper
    { x: centerX - clusterRadius * 0.5, y: topY + currentFlowerSize * 0.2, size: 0.6, angle: -45 }, // Left lower
    { x: centerX + clusterRadius * 0.8, y: topY - currentFlowerSize * 0.05, size: 0.8, angle: 25 }, // Right upper
    { x: centerX + clusterRadius * 0.4, y: topY + currentFlowerSize * 0.3, size: 0.5, angle: 45 }, // Right lower
  ];

  const generateFlowers = () => {
    const flowers: JSX.Element[] = [];
    
    for (let i = 0; i < numFlowers && i < flowerPositions.length; i++) {
      const pos = flowerPositions[i];
      if (!pos) continue;
      
      const flower = createWatercolorFlower(
        pos.x,
        pos.y,
        Math.max(5, currentFlowerSize * pos.size), // Minimum size of 5
        Math.min(1, Math.max(0.1, openness + (i * 0.1))), // Vary openness slightly
        i,
        pos.angle || 0
      );
      flowers.push(flower);
    }
    
    return flowers;
  };

  const generateStems = () => {
    const stems: JSX.Element[] = [];
    
    for (let i = 0; i < numFlowers && i < flowerPositions.length; i++) {
      const pos = flowerPositions[i];
      if (!pos) continue;
      
      const stemStartY = pos.y + Math.max(2, currentFlowerSize * pos.size * 0.4);
      const stemEndY = baseY;
      
      // Stems converge towards center bottom (bouquet style)
      const convergenceX = centerX + (pos.x - centerX) * 0.2;
      const convergenceY = baseY - stemHeight * 0.1;
      
      stems.push(
        <Path
          key={`stem-${i}`}
          d={`M ${pos.x} ${stemStartY} Q ${convergenceX} ${convergenceY} ${centerX + (pos.x - centerX) * 0.15} ${stemEndY}`}
          stroke="#8B9A9F"
          strokeWidth={Math.max(1, 1.5 + (normalizedScore / 100) * 1.5)}
          fill="none"
          strokeLinecap="round"
          opacity={0.75}
        />
      );
    }
    
    return stems;
  };

  const generateLeaves = () => {
    if (numFlowers < 2) return null;
    
    const leaves: JSX.Element[] = [];
    const numLeaves = Math.floor(2 + (normalizedScore / 100) * 3); // 2-5 leaves
    
    // Blue-grey colors matching the screenshot
    const leafColor = '#8B9A9F'; // muted blue-grey
    const leafColorLight = '#A8BEC5'; // lighter blue-grey
    
    for (let i = 0; i < numLeaves; i++) {
      const leafX = centerX + (i % 2 === 0 ? -1 : 1) * (size * 0.12) * (Math.floor(i / 2) + 1);
      const leafY = baseY - (stemHeight * 0.25) - (i * size * 0.07);
      const leafSize = size * (0.07 + (normalizedScore / 100) * 0.04);
      
      // Simple elongated leaf shape (watercolor style)
      leaves.push(
        <Path
          key={`leaf-${i}`}
          d={`M ${leafX} ${leafY} 
             Q ${leafX + (i % 2 === 0 ? -1 : 1) * leafSize * 0.3} ${leafY - leafSize * 0.4} 
             ${leafX + (i % 2 === 0 ? -1 : 1) * leafSize * 0.5} ${leafY - leafSize * 0.8}
             Q ${leafX + (i % 2 === 0 ? -1 : 1) * leafSize * 0.3} ${leafY - leafSize * 1.1} 
             ${leafX} ${leafY - leafSize * 1.2}
             Q ${leafX - (i % 2 === 0 ? -1 : 1) * leafSize * 0.3} ${leafY - leafSize * 1.1}
             ${leafX - (i % 2 === 0 ? -1 : 1) * leafSize * 0.5} ${leafY - leafSize * 0.8}
             Q ${leafX - (i % 2 === 0 ? -1 : 1) * leafSize * 0.3} ${leafY - leafSize * 0.4} 
             ${leafX} ${leafY} Z`}
          fill={i % 2 === 0 ? leafColorLight : leafColor}
          opacity={0.65}
          stroke={leafColor}
          strokeWidth={0.8}
        />
      );
    }
    
    return leaves;
  };

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Stems */}
        <G>
          {generateStems()}
        </G>
        
        {/* Leaves */}
        <G>
          {generateLeaves()}
        </G>
        
        {/* Flowers */}
        <G>
          {generateFlowers()}
        </G>
      </Svg>
    </View>
  );
};

// Create a watercolor-style pink flower (tulip/magnolia style)
const createWatercolorFlower = (
  x: number,
  y: number,
  size: number,
  openness: number,
  index: number,
  rotation: number = 0
): JSX.Element => {
  // Flower has 5-6 petals depending on openness
  const numPetals = openness > 0.5 ? 6 : 5;
  const petalSize = size * (0.35 + openness * 0.35);
  const centerSize = size * (0.12 + openness * 0.08);
  
  // Pink gradient colors - deeper fuchsia at base, lighter at tips (watercolor style)
  const pinkBase = '#E8B4B8'; // dustyPinkLight
  const pinkMid = '#D4A5A5'; // dustyPink
  const pinkTip = '#F5E6E8'; // very light pink/white
  const pinkDeep = '#C895A0'; // deeper pink/fuchsia
  const pinkVeryDeep = '#B87A8A'; // deepest pink
  
  const petals: JSX.Element[] = [];
  
  // Apply rotation
  const rotationRad = (rotation * Math.PI) / 180;
  
  for (let i = 0; i < numPetals; i++) {
    const angle = (i * 360) / numPetals + rotation;
    const radian = (angle * Math.PI) / 180;
    
    // Petal position - more closed when openness is low (bud-like)
    const spreadFactor = 0.5 + openness * 0.5;
    const petalX = x + Math.cos(radian) * petalSize * spreadFactor;
    const petalY = y + Math.sin(radian) * petalSize * spreadFactor;
    
    // Petal shape - tulip/magnolia style: elongated, rounded, cup-like
    // Base of petal (attached to center)
    const baseX = x + Math.cos(radian) * centerSize * 0.5;
    const baseY = y + Math.sin(radian) * centerSize * 0.5;
    
    // Petal curves outward and then back
    const controlX1 = x + Math.cos(radian) * petalSize * 0.4;
    const controlY1 = y + Math.sin(radian) * petalSize * 0.4;
    const controlX2 = x + Math.cos(radian) * petalSize * 0.6;
    const controlY2 = y + Math.sin(radian) * petalSize * 0.6;
    
    const petalPath = `M ${baseX} ${baseY}
      Q ${controlX1} ${controlY1} ${petalX} ${petalY}
      Q ${controlX2} ${controlY2} ${x + Math.cos(radian) * petalSize * 0.3} ${y + Math.sin(radian) * petalSize * 0.3}
      Q ${x + Math.cos(radian) * petalSize * 0.15} ${y + Math.sin(radian) * petalSize * 0.15} ${baseX} ${baseY} Z`;
    
    // Vary petal colors for watercolor depth effect
    const colorIndex = i % 4;
    const petalColor = colorIndex === 0 ? pinkVeryDeep : 
                      colorIndex === 1 ? pinkDeep : 
                      colorIndex === 2 ? pinkMid : pinkBase;
    
    // Base layer - deeper color
    petals.push(
      <Path
        key={`petal-base-${i}`}
        d={petalPath}
        fill={petalColor}
        opacity={0.9 - (index * 0.08)}
      />
    );
    
    // Overlay - lighter gradient at tips (watercolor effect)
    if (openness > 0.2) {
      const tipPath = `M ${petalX} ${petalY}
        Q ${x + Math.cos(radian) * petalSize * 0.5} ${y + Math.sin(radian) * petalSize * 0.5}
        ${x + Math.cos(radian) * petalSize * 0.35} ${y + Math.sin(radian) * petalSize * 0.35}
        Q ${x + Math.cos(radian) * petalSize * 0.25} ${y + Math.sin(radian) * petalSize * 0.25}
        ${x + Math.cos(radian) * petalSize * 0.2} ${y + Math.sin(radian) * petalSize * 0.2} Z`;
      
      petals.push(
        <Path
          key={`tip-${i}`}
          d={tipPath}
          fill={pinkTip}
          opacity={0.5 - (index * 0.05)}
        />
      );
    }
  }
  
  // Flower center (stamen) - only visible when flower is more open
  const center = openness > 0.3 ? (
    <G key="center-group">
      <Circle
        cx={x}
        cy={y}
        r={centerSize}
        fill={pinkVeryDeep}
        opacity={0.8}
      />
      <Circle
        cx={x}
        cy={y}
        r={centerSize * 0.7}
        fill={pinkDeep}
        opacity={0.9}
      />
      <Circle
        cx={x}
        cy={y}
        r={centerSize * 0.4}
        fill={pinkTip}
        opacity={0.7}
      />
    </G>
  ) : null;
  
  return (
    <G key={`flower-${x}-${y}-${index}`}>
      {petals}
      {center}
    </G>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
