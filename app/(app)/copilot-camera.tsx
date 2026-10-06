import React, { useState, useRef, useEffect } from 'react';
import { View, Pressable, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Sparkle, X } from 'phosphor-react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useCopilotStore } from '../../stores/copilotStore';
import { translateImageOCR } from '../../services/googleCloud';
import { Txt, Button, IconButton, useTheme } from '../../components/ui';
import { ScanFrame } from '../../components/copilot/ScanFrame';
import { getLangName } from '../../components/copilot/langs';
import { kikoSize } from '../../components/copilot/tokens';

export default function CopilotCameraScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { c, accent } = useTheme();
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

  const hasResult = !!localTranslatedText && !isScanning;
  const granted = !!cameraPermission?.granted;

  return (
    <View className="flex-1 bg-v-bg">
      <StatusBar style="light" />

      {/* Zone caméra (plein cadre au-dessus du panneau) */}
      <View className="flex-1 bg-black">
        {granted ? (
          <>
            <CameraView style={{ flex: 1 }} facing="back" ref={cameraRef} />

            {/* Voile pendant l'analyse */}
            {isScanning && (
              <View
                pointerEvents="none"
                className="absolute inset-0"
                style={{ backgroundColor: 'rgba(5,6,7,0.45)' }}
              />
            )}

            {/* Cadre de scan */}
            {!hasResult && (
              <View
                pointerEvents="none"
                style={{ position: 'absolute', left: 40, right: 40, top: '24%', height: '30%' }}
              >
                <ScanFrame scanning={isScanning} />
              </View>
            )}
          </>
        ) : (
          <View className="flex-1 justify-center items-center px-8">
            <Txt variant="bodyLg" className="text-center mb-6" style={{ color: '#F3EFE7' }}>
              Vendrio a besoin d'accéder à la caméra pour la traduction visuelle.
            </Txt>
            <Button label="Autoriser la caméra" onPress={() => requestCameraPermission()} className="self-stretch" />
          </View>
        )}

        {/* En-tête : fermer + intitulé */}
        <View
          className="absolute left-0 right-0 flex-row items-center px-4"
          style={{ top: insets.top + 8 }}
        >
          <IconButton
            accessibilityLabel="Fermer la traduction visuelle"
            onPress={handleClose}
            className="bg-v-bg"
          >
            <X size={20} color={c.text} weight="regular" />
          </IconButton>
          <View className="flex-1 items-center">
            <Txt variant="rowTitle" style={{ color: '#F3EFE7' }} accessibilityRole="header">
              {`Texte détecté → ${getLangName(targetLanguage)}`}
            </Txt>
          </View>
          <View className="w-[44px]" />
        </View>
      </View>

      {/* Panneau bas : r28 en haut, recouvre la caméra de 28 px */}
      <View
        className="bg-v-bg px-5 pt-5"
        style={{
          marginTop: -28,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          paddingBottom: Math.max(insets.bottom, 16) + 12,
        }}
      >
        {hasResult ? (
          <>
            <View className="flex-row items-center mb-3">
              <Sparkle size={16} color={accent} weight="fill" />
              <Txt variant="label" tone="accent" className="ml-2 flex-1">
                {botName}
              </Txt>
              <IconButton accessibilityLabel="Effacer le résultat" onPress={handleClear}>
                <X size={18} color={c.text} weight="regular" />
              </IconButton>
            </View>
            <ScrollView style={{ maxHeight: 260 }} showsVerticalScrollIndicator={false}>
              <Txt variant="section" tone="muted" className="mb-2">
                Texte détecté
              </Txt>
              <Txt variant="bodyLg" tone="muted" className="mb-4">
                {localSourceText}
              </Txt>
              <View className="h-px bg-v-border mb-4" />
              <Txt variant="section" tone="accent" className="mb-2">
                {`Traduction · ${getLangName(targetLanguage)}`}
              </Txt>
              <Txt variant="h2" accessibilityLiveRegion="polite">
                {localTranslatedText}
              </Txt>
            </ScrollView>
            <Button label="Nouvelle photo" variant="outline" small onPress={handleClear} className="mt-4" />
          </>
        ) : (
          <>
            <View className="flex-row items-start mb-4" accessibilityLiveRegion="polite">
              <Sparkle size={16} color={accent} weight="fill" style={{ marginTop: 3 }} />
              <Txt variant="bodySm" tone="strong" className="flex-1 ml-2">
                {isScanning
                  ? `${botName} · Analyse visuelle en cours…`
                  : `${botName} · Cadrez le texte à traduire, puis prenez la photo.`}
              </Txt>
            </View>
            <View className="items-center">
              {granted && !isScanning ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Prendre la photo et traduire"
                  onPress={handleTakePicture}
                  style={{
                    width: kikoSize.shutterOuter,
                    height: kikoSize.shutterOuter,
                    borderRadius: kikoSize.shutterOuter / 2,
                    borderWidth: 3,
                  }}
                  className="border-v-inverse items-center justify-center active:opacity-80"
                >
                  <View
                    className="bg-v-inverse"
                    style={{
                      width: kikoSize.shutterInner,
                      height: kikoSize.shutterInner,
                      borderRadius: kikoSize.shutterInner / 2,
                    }}
                  />
                </Pressable>
              ) : (
                <View style={{ height: kikoSize.shutterOuter }} />
              )}
            </View>
          </>
        )}
      </View>
    </View>
  );
}
