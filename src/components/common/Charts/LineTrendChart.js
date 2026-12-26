// src/components/common/Charts/LineTrendChart.js
import useMotion from '../../../hooks/useMotion';
import React from 'react';
import { View, Dimensions } from 'react-native';
import { VictoryChart, VictoryLine, VictoryAxis, VictoryTheme } from 'victory-native';
import { useTheme } from '../../../theme/ThemeProvider';

const screenWidth = Dimensions.get('window').width;

/**
 * Generic line chart for trend data used across Health/Wealth analytics.
 * data: [{ x: 'Mon', y: 10 }, { x: 'Tue', y: 14 }, ...]
 */
const LineTrendChart = ({ data, color, height = 220 }) => {
  const { colors } = useTheme();
  const motion = useMotion();
  const lineColor = color ?? colors.primary;

  return (
    <View accessible accessibilityLabel={data.map((point) => point.x + ' ' + point.y).join(', ')}>
      <VictoryChart
        theme={VictoryTheme.material}
        width={screenWidth - 48}
        height={height}
        padding={{ top: 20, bottom: 40, left: 44, right: 20 }}
      >
        <VictoryAxis
          style={{
            axis: { stroke: colors.border },
            tickLabels: { fill: colors.textMuted, fontSize: 10 },
          }}
        />
        <VictoryAxis
          dependentAxis
          style={{
            axis: { stroke: colors.border },
            grid: { stroke: colors.divider },
            tickLabels: { fill: colors.textMuted, fontSize: 10 },
          }}
        />
        <VictoryLine
          data={data}
          style={{ data: { stroke: lineColor, strokeWidth: 3 } }}
          animate={motion ? { duration: 400 } : undefined}
        />
      </VictoryChart>
    </View>
  );
};

export default LineTrendChart;
