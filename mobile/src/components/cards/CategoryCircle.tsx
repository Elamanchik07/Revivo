import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ICategory } from '@shared/types';
import { colors } from '../../theme/colors';

interface CategoryCircleProps {
  category: ICategory;
  onPress: () => void;
  isActive?: boolean;
}

export const CategoryCircle: React.FC<CategoryCircleProps> = ({
  category,
  onPress,
  isActive = false,
}) => {
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onPress}
      className="items-center mr-6"
    >
      <View
        className={`w-16 h-16 rounded-full items-center justify-center mb-2`}
        style={{
          backgroundColor: isActive ? colors.primary.light : '#FEE2E2', // Light red background
        }}
      >
        <MaterialCommunityIcons
          name={category.icon as any || 'help'}
          size={28}
          color={isActive ? '#FFFFFF' : colors.primary.default}
        />
      </View>
      <Text
        className={`text-xs font-inter-medium ${
          isActive ? 'text-primary' : 'text-text-primary'
        }`}
      >
        {category.name}
      </Text>
    </TouchableOpacity>
  );
};
