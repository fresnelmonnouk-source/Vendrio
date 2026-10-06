import { useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { ScrollView, View } from 'react-native';

import { TripOverview } from '../../../components/trip/TripOverview';
import { BackButton } from '../../../components/ui';

// « Mon voyage » (maquette) : un seul écran composé — héro, 4 tuiles, carte vol, itinéraire.
export default function VoyageDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <View className="flex-1 bg-v-bg">
      <StatusBar style="light" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 20 }}
      >
        <TripOverview
          voyageId={id ?? ''}
          header={
            <View className="flex-row">
              <BackButton />
            </View>
          }
        />
      </ScrollView>
    </View>
  );
}
