import React, { useState, useRef, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera/next';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useCopilotStore } from '../../stores/copilotStore';
import { translateImageOCR } from '../../services/googleCloud';

export default function CopilotCameraScreen() {
  const router = useRouter();
  const { targetLanguage, sourceLanguage, botName, setTranslationResult, addToHistory } =
    useCopilotStore();

  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const cameraRef = useRef<any>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [localSourceText, setLocalSourceText] = useState('');
  const [localTranslatedText, setLocalTranslatedText] = useState('');

  // Initial permission check
  useEffect(() => {
    if (cameraPermission && !cameraPermission.granted) {
      requestCameraPermission();
    }
  }, [cameraPermission]);

  async function handleTakePicture() {
    if (!cameraRef.current) return;

    setIsScanning(true);
    setLocalSourceText('');
    setLocalTranslatedText('');

    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.5, base64: false });
      const result = await translateImageOCR(photo.uri, targetLanguage);

      setLocalSourceText(result.source);
      setLocalTranslatedText(result.translated);

      // Update global store so it's visible in the voice chat too if needed
      setTranslationResult(result.source, result.translated);

      // Save to history
      addToHistory({
        userId: 'local-user',
        sourceText: result.source,
        translatedText: result.translated,
        sourceLanguage: sourceLanguage || 'fr',
        targetLanguage,
        type: 'vision',
      });
    } catch (error) {
      console.error('Camera capture error:', error);
    } finally {
      setIsScanning(false);
    }
  }

  const handleClose = () => {
    router.back();
  };

  const handleClear = () => {
    setLocalSourceText('');
    setLocalTranslatedText('');
    setTranslationResult('', '');
  };

  return (
    <SafeAreaView className="flex-1 bg-black">
      {/* Header */}
      <View className="px-6 py-4 flex-row justify-between items-center bg-black">
        <TouchableOpacity
          onPress={handleClose}
          className="w-10 h-10 bg-white/10 rounded-full items-center justify-center"
        >
          <Ionicons name="close" size={24} color="white" />
        </TouchableOpacity>
        <Text className="text-white font-bold text-lg tracking-wider">{`LENS ${botName}`}</Text>
        <View className="w-10" />
      </View>

      <View className="flex-1 px-4 pb-6">
        {!cameraPermission?.granted ? (
          <View className="flex-1 justify-center items-center">
            <Text className="text-white mb-4 text-center">
              TravelFlow AI a besoin d'accéder à la caméra pour la traduction visuelle.
            </Text>
            <TouchableOpacity
              onPress={requestCameraPermission}
              className="bg-primary px-6 py-3 rounded-full"
            >
              <Text className="text-white font-bold">Autoriser la caméra</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View className="flex-1 rounded-[32px] overflow-hidden bg-black relative border border-white/10">
            <CameraView style={{ flex: 1 }} facing="back" ref={cameraRef} />

            {/* Scanning Overlay */}
            {isScanning && (
              <View className="absolute inset-0 bg-black/60 items-center justify-center z-10">
                <Animated.View entering={FadeIn} className="items-center">
                  <Ionicons name="scan-outline" size={80} color="#FF6B35" />
                  <Text className="text-white mt-4 font-bold text-lg">Analyse visuelle...</Text>
                </Animated.View>
              </View>
            )}

            {/* Result Overlay */}
            {!!localTranslatedText && !isScanning && (
              <View className="absolute inset-0 bg-black/80 p-6 pt-10 z-20">
                <TouchableOpacity
                  className="absolute top-4 right-4 bg-white/20 w-10 h-10 rounded-full items-center justify-center z-30"
                  onPress={handleClear}
                >
                  <Ionicons name="close" size={20} color="white" />
                </TouchableOpacity>
                <ScrollView showsVerticalScrollIndicator={false}>
                  <Text className="text-gray-400 text-xs font-bold tracking-widest uppercase mb-2">
                    Texte détecté
                  </Text>
                  <Text className="text-white text-lg font-medium mb-8">{`"${localSourceText}"`}</Text>

                  <View className="h-px bg-white/20 w-full mb-8" />

                  <Text className="text-primary text-xs font-bold tracking-widest uppercase mb-2">{`Traduction (${targetLanguage})`}</Text>
                  <Text
                    className="text-white text-3xl font-bold"
                    style={{ fontFamily: 'PlayfairDisplay_700Bold' }}
                  >
                    {localTranslatedText}
                  </Text>
                </ScrollView>
              </View>
            )}

            {/* Capture Button */}
            {!isScanning && !localTranslatedText && (
              <View className="absolute bottom-8 left-0 right-0 items-center z-10">
                <TouchableOpacity
                  onPress={handleTakePicture}
                  className="w-20 h-20 rounded-full border-4 border-white items-center justify-center shadow-lg"
                >
                  <View className="w-16 h-16 rounded-full bg-white/50" />
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}
