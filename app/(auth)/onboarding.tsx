import React, { useState } from 'react';
import { View, Text, TouchableOpacity, SafeAreaView, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';

const { width } = Dimensions.get('window');

const SLIDES = [
  {
    id: '1',
    title: 'Créez votre voyage sur mesure',
    description: 'Une IA intelligente pour planifier des vacances qui vous ressemblent vraiment.',
  },
  {
    id: '2',
    title: 'Vos documents accessibles',
    description: 'Passeports, billets, réservations : tout au même endroit, même hors ligne.',
  },
  {
    id: '3',
    title: 'KIKO, votre traducteur',
    description: 'Traduisez la voix, les textes et les panneaux instantanément partout dans le monde.',
  }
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
    router.navigate('/(auth)/login');
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      {/* Bouton Passer toujours visible en haut droite */}
      <View className="w-full flex-row justify-end px-6 pt-6 h-14">
        <TouchableOpacity onPress={skip} className="p-2">
          <Text className="text-secondary font-bold text-lg">Passer</Text>
        </TouchableOpacity>
      </View>

      {/* Contenu principal de la Slide */}
      <View className="flex-1 items-center justify-center p-6">
        <View className="w-full aspect-square bg-[#FFECE4] rounded-[40px] mb-10 flex items-center justify-center border border-primary/20 shadow-sm">
          {/* Illustration simulée */}
          <Text className="text-primary/40 font-title text-xl text-center px-4">
            Illustration TravelFlow AI {currentIndex + 1}
          </Text>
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
              className={`h-2.5 rounded-full transition-all duration-300 ${
                index === currentIndex ? 'w-10 bg-primary' : 'w-2.5 bg-gray-300'
              }`}
            />
          ))}
        </View>

        {currentIndex === SLIDES.length - 1 ? (
          <View className="space-y-4">
            <TouchableOpacity
              onPress={() => router.navigate('/(auth)/register/step-1')}
              className="bg-primary w-full h-14 rounded-full items-center justify-center shadow-md active:opacity-80"
            >
              <Text className="text-white font-bold text-lg font-body">Commencer gratuitement →</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.navigate('/(auth)/login')}
              className="w-full h-14 rounded-full items-center justify-center border-2 border-gray-200 active:bg-gray-50"
            >
              <Text className="text-gray-700 font-bold text-lg font-body">J'ai déjà un compte</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity 
            onPress={handleNext}
            className="bg-primary w-full h-14 rounded-full items-center justify-center shadow-md active:opacity-80"
          >
            <Text className="text-white font-bold text-lg font-body">Suivant →</Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}
