import React from 'react';
import { View, Text, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { IListing } from '@shared/types';
import { colors } from '../../theme/colors';

interface ListingCardProps {
  listing: IListing;
  onPress: () => void;
  onFavoritePress?: () => void;
  isFavorited?: boolean;
}

export const ListingCard: React.FC<ListingCardProps> = ({
  listing,
  onPress,
  onFavoritePress,
  isFavorited = false,
}) => {
  // Calculate discount percentage
  const discount = listing.originalPrice && listing.originalPrice > listing.price
    ? Math.round(((listing.originalPrice - listing.price) / listing.originalPrice) * 100)
    : 0;

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={onPress}
      className="bg-card rounded-3xl overflow-hidden w-40 mr-4 mb-4"
      style={{
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 15,
        elevation: 4,
      }}
    >
      {/* Image Container */}
      <View className="h-40 w-full relative">
        <Image
          source={{ uri: listing.images[0] || 'https://via.placeholder.com/300' }}
          className="w-full h-full"
          resizeMode="cover"
        />
        
        {/* Discount Badge */}
        {discount > 0 && (
          <View className="absolute top-3 left-3 bg-primary px-2 py-1 rounded-lg">
            <Text className="text-white font-inter-bold text-xs">
              -{discount}%
            </Text>
          </View>
        )}

        {/* Category Tag */}
        <View className="absolute bottom-3 left-3 bg-white/90 px-2 py-1 rounded-lg flex-row items-center">
          <Text className="text-text-primary font-inter-medium text-[10px]">
            {listing.category.name || 'Category'}
          </Text>
        </View>
      </View>

      {/* Content Container */}
      <View className="p-3">
        <Text className="font-inter-semibold text-text-primary text-sm mb-1" numberOfLines={1}>
          {listing.title}
        </Text>
        
        {/* Date/Time or custom details */}
        {listing.details && Object.keys(listing.details).length > 0 && (
          <View className="flex-row items-center mb-1">
            <Ionicons name="calendar-outline" size={12} color={colors.text.muted} />
            <Text className="font-inter text-text-muted text-xs ml-1" numberOfLines={1}>
              {Object.values(listing.details)[0]}
            </Text>
          </View>
        )}

        {/* Location */}
        {listing.location?.city && (
          <View className="flex-row items-center mb-2">
            <Ionicons name="location-outline" size={12} color={colors.text.muted} />
            <Text className="font-inter text-text-muted text-xs ml-1" numberOfLines={1}>
              {listing.location.city}
              {listing.location.country ? `, ${listing.location.country}` : ''}
            </Text>
          </View>
        )}

        {/* Footer: Price & Favorite */}
        <View className="flex-row items-center justify-between mt-auto pt-1">
          <View className="flex-row items-end">
            <Text className="font-inter-bold text-primary text-base">
              ${listing.price}
            </Text>
            {(listing.originalPrice ?? 0) > listing.price && (
              <Text className="font-inter text-text-muted text-xs ml-1 line-through mb-0.5">
                ${listing.originalPrice}
              </Text>
            )}
          </View>

          {onFavoritePress && (
            <TouchableOpacity onPress={onFavoritePress} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Ionicons
                name={isFavorited ? 'heart' : 'heart-outline'}
                size={20}
                color={isFavorited ? colors.primary.default : colors.text.muted}
              />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};
