/**
 * Botanical Background Component - Maximalist watercolor botanical elements
 * Large flowers, leaves, and decorative elements for backgrounds
 */
import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Path, Circle, Ellipse, G } from 'react-native-svg';
import { colors } from '../theme/colors';

interface BotanicalBackgroundProps {
  variant?: 'home' | 'cycle' | 'insights' | 'chat';
  opacity?: number;
}

export const BotanicalBackground: React.FC<BotanicalBackgroundProps> = ({ 
  variant = 'home',
  opacity = 0.15 
}) => {
  // Large Monstera leaf path
  const monsteraLeaf = `
    M 50,20 
    Q 45,30 50,50
    Q 55,70 60,90
    Q 65,110 70,130
    Q 75,150 80,170
    Q 85,190 90,210
    Q 95,230 100,250
    Q 105,270 110,290
    Q 115,310 120,330
    Q 125,350 130,370
    Q 135,390 140,410
    Q 145,430 150,450
    Q 155,470 160,490
    Q 165,510 170,530
    Q 175,550 180,570
    Q 185,590 190,610
    Q 195,630 200,650
    Q 205,670 210,690
    Q 215,710 220,730
    Q 225,750 230,770
    Q 235,790 240,810
    Q 245,830 250,850
    Q 255,870 260,890
    Q 265,910 270,930
    Q 275,950 280,970
    Q 285,990 290,1010
    Q 295,1030 300,1050
    Q 305,1070 310,1090
    Q 315,1110 320,1130
    Q 325,1150 330,1170
    Q 335,1190 340,1210
    Q 345,1230 350,1250
    Q 355,1270 360,1290
    Q 365,1310 370,1330
    Q 375,1350 380,1370
    Q 385,1390 390,1410
    Q 395,1430 400,1450
    Q 405,1470 410,1490
    Q 415,1510 420,1530
    Q 425,1550 430,1570
    Q 435,1590 440,1610
    Q 445,1630 450,1650
    Q 455,1670 460,1690
    Q 465,1710 470,1730
    Q 475,1750 480,1770
    Q 485,1790 490,1810
    Q 495,1830 500,1850
    Q 505,1870 510,1890
    Q 515,1910 520,1930
    Q 525,1950 530,1970
    Q 535,1990 540,2010
    Q 545,2030 550,2050
    Q 555,2070 560,2090
    Q 565,2110 570,2130
    Q 575,2150 580,2170
    Q 585,2190 590,2210
    Q 595,2230 600,2250
    Q 605,2270 610,2290
    Q 615,2310 620,2330
    Q 625,2350 630,2370
    Q 635,2390 640,2410
    Q 645,2430 650,2450
    Q 655,2470 660,2490
    Q 665,2510 670,2530
    Q 675,2550 680,2570
    Q 685,2590 690,2610
    Q 695,2630 700,2650
    Q 705,2670 710,2690
    Q 715,2710 720,2730
    Q 725,2750 730,2770
    Q 735,2790 740,2810
    Q 745,2830 750,2850
    Q 755,2870 760,2890
    Q 765,2910 770,2930
    Q 775,2950 780,2970
    Q 785,2990 790,3010
    Q 795,3030 800,3050
    Q 805,3070 810,3090
    Q 815,3110 820,3130
    Q 825,3150 830,3170
    Q 835,3190 840,3210
    Q 845,3230 850,3250
    Q 855,3270 860,3290
    Q 865,3310 870,3330
    Q 875,3350 880,3370
    Q 885,3390 890,3410
    Q 895,3430 900,3450
    Q 905,3470 910,3490
    Q 915,3510 920,3530
    Q 925,3550 930,3570
    Q 935,3590 940,3610
    Q 945,3630 950,3650
    Q 955,3670 960,3690
    Q 965,3710 970,3730
    Q 975,3750 980,3770
    Q 985,3790 990,3810
    Q 995,3830 1000,3850
    L 1000,20 Z
  `;

  // Simplified large Monstera leaf
  const simpleMonstera = `
    M 100,50
    Q 120,100 140,200
    Q 160,300 180,400
    Q 200,500 220,600
    Q 240,700 260,800
    Q 280,900 300,1000
    Q 320,1100 340,1200
    Q 360,1300 380,1400
    Q 400,1500 420,1600
    Q 440,1700 460,1800
    Q 480,1900 500,2000
    L 500,50 Z
  `;

  // Large Lily flower
  const lilyFlower = `
    M 400,800
    Q 380,750 360,700
    Q 340,650 320,600
    Q 300,550 280,500
    Q 260,450 240,400
    Q 220,350 200,300
    Q 180,250 160,200
    Q 140,150 120,100
    Q 100,50 80,0
    Q 100,50 120,100
    Q 140,150 160,200
    Q 180,250 200,300
    Q 220,350 240,400
    Q 260,450 280,500
    Q 300,550 320,600
    Q 340,650 360,700
    Q 380,750 400,800
    Z
  `;

  // Large Pansy flower
  const pansyFlower = `
    M 600,400
    Q 580,350 560,300
    Q 540,250 520,200
    Q 500,150 480,100
    Q 460,50 440,0
    Q 460,50 480,100
    Q 500,150 520,200
    Q 540,250 560,300
    Q 580,350 600,400
    Z
  `;

  return (
    <View style={[styles.container, { opacity }]} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 1200 2400" preserveAspectRatio="xMidYMid slice">
        {/* Large Monstera Leaf - Top Left */}
        <G transform="translate(-100, -50) scale(1.5)">
          <Path
            d={simpleMonstera}
            fill={colors.deepForest}
            opacity={0.25}
          />
          {/* Leaf holes/fenestrations */}
          <Ellipse cx="250" cy="600" rx="40" ry="60" fill={colors.background} opacity={0.8} />
          <Ellipse cx="300" cy="800" rx="50" ry="70" fill={colors.background} opacity={0.8} />
          <Ellipse cx="350" cy="1000" rx="45" ry="65" fill={colors.background} opacity={0.8} />
          <Ellipse cx="400" cy="1200" rx="55" ry="75" fill={colors.background} opacity={0.8} />
        </G>

        {/* Large Lily Flower - Top Right */}
        <G transform="translate(800, 100) scale(2)">
          <Path
            d={lilyFlower}
            fill={colors.dustyRose}
            opacity={0.3}
          />
          {/* Lily center */}
          <Circle cx="400" cy="400" r="60" fill={colors.sunKissedOchre} opacity={0.4} />
          {/* Lily stamens */}
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Circle
              key={i}
              cx={400 + Math.cos(i * Math.PI / 3) * 40}
              cy={400 + Math.sin(i * Math.PI / 3) * 40}
              r="8"
              fill={colors.sunKissedOchre}
              opacity={0.6}
            />
          ))}
        </G>

        {/* Large Pansy Cluster - Middle Right */}
        <G transform="translate(700, 1200) scale(1.8)">
          {/* Pansy 1 */}
          <Path
            d={pansyFlower}
            fill={colors.eveningPlum}
            opacity={0.25}
          />
          <Circle cx="600" cy="200" r="35" fill={colors.sunKissedOchre} opacity={0.5} />
          
          {/* Pansy 2 */}
          <G transform="translate(150, 50)">
            <Path
              d={pansyFlower}
              fill={colors.dustyRose}
              opacity={0.25}
            />
            <Circle cx="600" cy="200" r="35" fill={colors.sunKissedOchre} opacity={0.5} />
          </G>
        </G>

        {/* Large Lotus - Bottom Left */}
        <G transform="translate(50, 1800) scale(2.5)">
          {/* Lotus petals */}
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <Ellipse
              key={i}
              cx={300 + Math.cos(i * Math.PI / 4) * 80}
              cy={300 + Math.sin(i * Math.PI / 4) * 80}
              rx="50"
              ry="120"
              fill={colors.dustyRose}
              opacity={0.2}
              transform={`rotate(${i * 45}, 300, 300)`}
            />
          ))}
          {/* Lotus center */}
          <Circle cx="300" cy="300" r="50" fill={colors.sunKissedOchre} opacity={0.4} />
        </G>

        {/* Decorative watercolor blobs */}
        <Circle cx="200" cy="600" r="120" fill={colors.mutedSage} opacity={0.15} />
        <Circle cx="1000" cy="800" r="100" fill={colors.peachPastel} opacity={0.15} />
        <Circle cx="300" cy="1500" r="130" fill={colors.dustyRose} opacity={0.12} />
        <Circle cx="900" cy="1800" r="110" fill={colors.eveningPlum} opacity={0.15} />
        <Circle cx="500" cy="2200" r="140" fill={colors.sunKissedOchre} opacity={0.12} />

        {/* Gold speckles */}
        {Array.from({ length: 30 }).map((_, i) => (
          <Circle
            key={`speckle-${i}`}
            cx={Math.random() * 1200}
            cy={Math.random() * 2400}
            r={3 + Math.random() * 5}
            fill={colors.sunKissedOchre}
            opacity={0.3}
          />
        ))}
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    height: '100%',
    width: '100%',
    zIndex: 0,
  },
});
