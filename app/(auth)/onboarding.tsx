import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Dimensions, ActivityIndicator, Platform, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

const { width } = Dimensions.get('window');

const SLIDES = [
  {
    id: '1',
    title: 'Créez votre voyage sur mesure',
    description: 'Une IA intelligente pour planifier des vacances qui vous ressemblent vraiment.',
    image: require('../../assets/illustrations/illustration_1.png'),
  },
  {
    id: '2',
    title: 'Vos documents accessibles',
    description: 'Passeports, billets, réservations : tout au même endroit, même hors ligne.',
    image: require('../../assets/illustrations/illustration_2.png'),
  },
  {
    id: '3',
    title: 'KIKO, votre traducteur',
    description:
      'Traduisez la voix, les textes et les panneaux instantanément partout dans le monde.',
    image: require('../../assets/illustrations/illustration_3.png'),
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const [currentIndex, setCurrentIndex] = useState(0);

  const handleNext = () => {
    if (currentIndex < SLIDES.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const skip = () => {
    router.push('/login');
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      {/* Bouton Passer toujours visible en haut droite */}
      <View className="w-full flex-row justify-end px-6 pt-12 h-20">
        <TouchableOpacity onPress={skip} className="p-3">
          <Text className="text-secondary font-bold text-lg">Passer</Text>
        </TouchableOpacity>
      </View>

      {/* Contenu principal de la Slide */}
      <View className="flex-1 items-center justify-center p-6">
        <View className="w-full aspect-square mb-10 overflow-hidden">
          <Image
            source={SLIDES[currentIndex].image}
            className="w-full h-full"
            resizeMode="contain"
          />
        </View>

        <Text className="font-title text-3xl text-center font-bold text-gray-900 mb-4 px-2">
          {SLIDES[currentIndex].title}
        </Text>
        <Text className="font-body text-center text-gray-600 text-[17px] leading-relaxed px-5">
          {SLIDES[currentIndex].description}
        </Text>
      </View>

      {/* Pagination et Boutons d'action */}
      <View className="w-full px-6 pb-12 pt-4">
        <View className="flex-row justify-center mb-8 space-x-3">
          {SLIDES.map((_, index) => (
            <View
              key={index}
              className={`h-2.5 rounded-full ${
                index === currentIndex ? 'w-10 bg-primary' : 'w-2.5 bg-gray-300'
              }`}
            />
          ))}
        </View>

        {currentIndex === SLIDES.length - 1 ? (
          <View className="gap-5">
            <TouchableOpacity
              onPress={() => router.push('/register/step-1')}
              className="bg-primary w-full h-[60px] rounded-2xl items-center justify-center shadow-lg active:opacity-90"
            >
              <Text className="text-white font-bold text-xl font-body">Commencer gratuitement</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push('/login')}
              className="w-full h-[52px] rounded-2xl items-center justify-center bg-white border border-gray-200 active:bg-gray-50 shadow-sm"
            >
              <Text className="text-gray-600 font-bold text-[17px] font-body">
                J'ai déjà un compte
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            onPress={handleNext}
            className="bg-primary w-full h-[60px] rounded-full items-center justify-center shadow-lg active:opacity-90"
          >
            <Text className="text-white font-bold text-xl font-body">Suivant →</Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}
