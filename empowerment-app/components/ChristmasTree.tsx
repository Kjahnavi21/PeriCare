/**
 * ChristmasTree Component - Progressive Growth Visualization
 * Grows from empty trunk -> 1 layer -> 2 layers -> 3 layers
 * Then scales vertically as score increases
 */
import React from 'react';
import { View } from 'react-native';
import Svg, { Polygon, Rect, Circle } from 'react-native-svg';
import { colors } from '../theme/colors';

interface ChristmasTreeProps {
  score: number; // 0-100
  size?: number;
}

export const ChristmasTree: React.FC<ChristmasTreeProps> = ({ 
  score = 0, 
  size = 180 
}) => {
  // Calculate growth stages based on score
  // 0-25: Just trunk
  // 25-50: Trunk + 1 layer
  // 50-75: Trunk + 2 layers
  // 75-100: Trunk + 3 layers (full tree, then scale up)
  
  const layers = Math.min(3, Math.floor(score / 25));
  const hasLayer1 = score >= 25;
  const hasLayer2 = score >= 50;
  const hasLayer3 = score >= 75;
  
  // Calculate vertical scale for scores above 75
  const verticalScale = score > 75 ? 1 + ((score - 75) / 100) : 1;
  
  // Base dimensions
  const baseSize = size;
  const treeHeight = baseSize * verticalScale;
  
  // Trunk dimensions (proportional to tree height)
  const trunkWidth = baseSize * 0.15;
  const trunkHeight = treeHeight * 0.25;
  const trunkX = (baseSize - trunkWidth) / 2;
  const trunkY = treeHeight - trunkHeight;
  
  // Layer dimensions (gets smaller towards top)
  const layer1Width = baseSize * 0.7;
  const layer1Height = treeHeight * 0.22;
  
  const layer2Width = baseSize * 0.55;
  const layer2Height = treeHeight * 0.22;
  
  const layer3Width = baseSize * 0.4;
  const layer3Height = treeHeight * 0.22;
  
  // Layer positions (stacked from bottom to top)
  const layer1Y = trunkY - layer1Height * 0.8;
  const layer2Y = layer1Y - layer2Height * 0.8;
  const layer3Y = layer2Y - layer3Height * 0.8;
  
  // Colors - Using new botanical vintage modern palette
  const greenColor = colors.deepForest; // Deep Forest for tree layers
  const lightGreenColor = colors.mutedSage; // Muted Sage for variety
  const brownColor = '#6B4423'; // Brown for trunk (kept for natural look)
  const starColor = colors.sunKissedOchre; // Sun-Kissed Ochre for star
  const ornamentColors = [
    colors.dustyRose,      // Dusty Rose
    colors.sunKissedOchre, // Sun-Kissed Ochre
    colors.mutedSage,      // Muted Sage
    colors.eveningPlum,    // Evening Plum
    colors.deepForest,     // Deep Forest
  ];
  
  // Create triangle polygon points
  const createTriangle = (centerX: number, topY: number, width: number, height: number) => {
    const left = centerX - width / 2;
    const right = centerX + width / 2;
    const bottom = topY + height;
    return `${left},${bottom} ${centerX},${topY} ${right},${bottom}`;
  };
  
  const centerX = baseSize / 2;
  
  // Generate ornament positions for each layer
  const getOrnaments = (layerIndex: number, width: number, y: number, height: number) => {
    const ornaments: { x: number; y: number; color: string }[] = [];
    const numOrnaments = 3 + layerIndex; // More ornaments on lower layers
    
    for (let i = 0; i < numOrnaments; i++) {
      const angle = (i / numOrnaments) * Math.PI;
      const radius = (width / 2) * 0.6;
      const x = centerX + Math.cos(angle) * radius * (Math.random() * 0.5 + 0.5);
      const ornamentY = y + height * (0.3 + Math.random() * 0.6);
      ornaments.push({
        x,
        y: ornamentY,
        color: ornamentColors[i % ornamentColors.length]
      });
    }
    return ornaments;
  };

  return (
    <View style={{ width: baseSize, height: baseSize, alignItems: 'center', justifyContent: 'flex-end' }}>
      <Svg width={baseSize} height={treeHeight} viewBox={`0 0 ${baseSize} ${treeHeight}`}>
        {/* Trunk - always visible */}
        <Rect
          x={trunkX}
          y={trunkY}
          width={trunkWidth}
          height={trunkHeight}
          fill={brownColor}
          rx={trunkWidth * 0.1}
        />
        
        {/* Layer 1 - Bottom layer */}
        {hasLayer1 && (
          <>
            <Polygon
              points={createTriangle(centerX, layer1Y, layer1Width, layer1Height)}
              fill={greenColor}
              opacity={0.95}
            />
            {/* Ornaments for layer 1 */}
            {getOrnaments(0, layer1Width, layer1Y, layer1Height).map((ornament, i) => (
              <Circle
                key={`l1-${i}`}
                cx={ornament.x}
                cy={ornament.y}
                r={baseSize * 0.025}
                fill={ornament.color}
              />
            ))}
          </>
        )}
        
        {/* Layer 2 - Middle layer */}
        {hasLayer2 && (
          <>
            <Polygon
              points={createTriangle(centerX, layer2Y, layer2Width, layer2Height)}
              fill={lightGreenColor}
              opacity={0.95}
            />
            {/* Ornaments for layer 2 */}
            {getOrnaments(1, layer2Width, layer2Y, layer2Height).map((ornament, i) => (
              <Circle
                key={`l2-${i}`}
                cx={ornament.x}
                cy={ornament.y}
                r={baseSize * 0.025}
                fill={ornament.color}
              />
            ))}
          </>
        )}
        
        {/* Layer 3 - Top layer */}
        {hasLayer3 && (
          <>
            <Polygon
              points={createTriangle(centerX, layer3Y, layer3Width, layer3Height)}
              fill={greenColor}
              opacity={0.95}
            />
            {/* Ornaments for layer 3 */}
            {getOrnaments(2, layer3Width, layer3Y, layer3Height).map((ornament, i) => (
              <Circle
                key={`l3-${i}`}
                cx={ornament.x}
                cy={ornament.y}
                r={baseSize * 0.025}
                fill={ornament.color}
              />
            ))}
            
            {/* Star on top - only when tree is complete */}
            <Polygon
              points={`
                ${centerX},${layer3Y - baseSize * 0.05}
                ${centerX + baseSize * 0.025},${layer3Y + baseSize * 0.01}
                ${centerX + baseSize * 0.055},${layer3Y + baseSize * 0.015}
                ${centerX + baseSize * 0.035},${layer3Y + baseSize * 0.04}
                ${centerX + baseSize * 0.045},${layer3Y + baseSize * 0.07}
                ${centerX},${layer3Y + baseSize * 0.05}
                ${centerX - baseSize * 0.045},${layer3Y + baseSize * 0.07}
                ${centerX - baseSize * 0.035},${layer3Y + baseSize * 0.04}
                ${centerX - baseSize * 0.055},${layer3Y + baseSize * 0.015}
                ${centerX - baseSize * 0.025},${layer3Y + baseSize * 0.01}
              `}
              fill={starColor}
            />
          </>
        )}
      </Svg>
    </View>
  );
};
