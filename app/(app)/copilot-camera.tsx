import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Images, Lightning, Sparkle, X } from 'phosphor-react-native';
import React, { useState, useRef, useEffect } from 'react';
import { View, Pressable, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScanFrame } from '../../components/copilot/ScanFrame';
import { getLangName } from '../../components/copilot/langs';
import { camera, kikoSize } from '../../components/copilot/tokens';
import { Txt, Button, useTheme } from '../../components/ui';
import { translateImageOCR } from '../../services/googleCloud';
import { useCopilotStore } from '../../stores/copilotStore';

export default function CopilotCameraScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { c, accentText, onAccent } = useTheme();
  const { targetLanguage, sourceLanguage, botName, setTranslationResult, addToHistory } =
    useCopilotStore();

  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const cameraRef = useRef<any>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [torch, setTorch] = useState(false);
  const [localSourceText, setLocalSourceText] = useState('');
  const [localTranslatedText, setLocalTranslatedText] = useState('');

  // Initial permission check
  useEffect(() => {
    if (cameraPermission && !cameraPermission.granted) {
      requestCameraPermission();
    }
  }, [cameraPermission]);

  async function translateUri(uri: string) {
    const result = await translateImageOCR(uri, targetLanguage);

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
  }

  async function handleTakePicture() {
    if (!cameraRef.current) return;

    setIsScanning(true);
    setLocalSourceText('');
    setLocalTranslatedText('');

    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.5, base64: false });
      await translateUri(photo.uri);
    } catch (error) {
      console.error('Camera capture error:', error);
    } finally {
      setIsScanning(false);
    }
  }

  async function handlePickFromGallery() {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') return;
      const picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.5,
      });
      if (picked.canceled || !picked.assets[0]?.uri) return;
      setIsScanning(true);
      setLocalSourceText('');
      setLocalTranslatedText('');
      await translateUri(picked.assets[0].uri);
    } catch (error) {
      console.error('Gallery translate error:', error);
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
  const top = insets.top + 10;

  return (
    <View className="flex-1 bg-v-bg">
      <StatusBar style="light" />

      {/* Zone caméra (plein cadre au-dessus du panneau) */}
      <View className="flex-1" style={{ backgroundColor: camera.bg }}>
        {granted ? (
          <>
            <CameraView style={{ flex: 1 }} facing="back" ref={cameraRef} enableTorch={torch} />

            {/* Voile pendant l'analyse */}
            {isScanning && (
              <View
                pointerEvents="none"
                className="absolute inset-0"
                style={{ backgroundColor: c.scrim }}
              />
            )}

            {/* Cadre de scan : left/right 40, top 200, h 260, bord 2 */}
            {!hasResult && (
              <View
                pointerEvents="none"
                style={{ position: 'absolute', left: 40, right: 40, top: 200, height: 260 }}
              >
                <ScanFrame scanning={isScanning} borderWidth={2} />
              </View>
            )}
          </>
        ) : (
          <View className="flex-1 justify-center items-center px-8">
            <Txt variant="bodyLg" className="text-center mb-6" style={{ color: camera.onCamera }}>
              Vendrio a besoin d'accéder à la caméra pour la traduction visuelle.
            </Txt>
            <Button
              label="Autoriser la caméra"
              onPress={() => requestCameraPermission()}
              className="self-stretch"
            />
          </View>
        )}

        {/* Fermer 40x40, sans bordure, fond translucide */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fermer la traduction visuelle"
          onPress={handleClose}
          hitSlop={2}
          className="absolute items-center justify-center active:opacity-70"
          style={{
            top,
            left: 18,
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: camera.chrome,
          }}
        >
          <X size={18} color={camera.onCamera} weight="regular" />
        </Pressable>

        {/* Libellé central source → cible */}
        <View
          pointerEvents="none"
          className="absolute left-0 right-0 items-center"
          style={{ top: top + 4 }}
        >
          <Txt variant="chip" accessibilityRole="header" style={{ color: camera.onCamera }}>
            {`Détection auto → ${getLangName(targetLanguage)}`}
          </Txt>
        </View>
      </View>

      {/* Panneau bas : r28 en haut, recouvre la caméra de 28 px, padding 20 20 40 */}
      <View
        className="bg-v-bg px-5 pt-5"
        style={{
          marginTop: -28,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          paddingBottom: 40,
          gap: 16,
        }}
      >
        {hasResult ? (
          <>
            <View className="flex-row items-center">
              <Sparkle size={14} color={accentText} weight="fill" style={{ marginRight: 6 }} />
              <Txt
                variant="bodySm"
                tone="strong"
                className="flex-1"
                accessibilityLiveRegion="polite"
              >
                <Txt variant="bodySm" tone="accent" style={{ fontFamily: 'Manrope_800ExtraBold' }}>
                  {botName}
                </Txt>
                {` · Texte traduit en ${getLangName(targetLanguage).toLowerCase()}.`}
              </Txt>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Effacer le résultat"
                onPress={handleClear}
                hitSlop={2}
                className="w-[40px] h-[40px] rounded-full bg-v-surface items-center justify-center active:opacity-70"
              >
                <X size={18} color={c.text} weight="regular" />
              </Pressable>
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
            <Button label="Nouvelle photo" variant="outline" small onPress={handleClear} />
          </>
        ) : (
          <>
            <View className="flex-row items-start" accessibilityLiveRegion="polite">
              <Sparkle
                size={14}
                color={accentText}
                weight="fill"
                style={{ marginTop: 4, marginRight: 6 }}
              />
              <Txt variant="bodySm" tone="strong" className="flex-1" style={{ lineHeight: 21 }}>
                <Txt variant="bodySm" tone="accent" style={{ fontFamily: 'Manrope_800ExtraBold' }}>
                  {botName}
                </Txt>
                {isScanning
                  ? ' · Analyse visuelle en cours…'
                  : ' · Cadrez le texte à traduire, puis prenez la photo.'}
              </Txt>
            </View>
            <View className="flex-row items-center justify-around">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Choisir une photo dans la galerie"
                disabled={!granted || isScanning}
                onPress={handlePickFromGallery}
                className="bg-v-surface items-center justify-center active:opacity-70"
                style={{
                  width: kikoSize.roundAction,
                  height: kikoSize.roundAction,
                  borderRadius: kikoSize.roundAction / 2,
                  opacity: !granted || isScanning ? 0.5 : 1,
                }}
              >
                <Images size={20} color={c.text} weight="regular" />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Prendre la photo et traduire"
                disabled={!granted || isScanning}
                onPress={handleTakePicture}
                style={{
                  width: kikoSize.shutterOuter,
                  height: kikoSize.shutterOuter,
                  borderRadius: kikoSize.shutterOuter / 2,
                  borderWidth: 4,
                  opacity: !granted || isScanning ? 0.5 : 1,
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
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={torch ? 'Éteindre le flash' : 'Allumer le flash'}
                accessibilityState={{ selected: torch }}
                disabled={!granted}
                onPress={() => setTorch((t) => !t)}
                className={`items-center justify-center active:opacity-70 ${torch ? 'bg-v-accent' : 'bg-v-surface'}`}
                style={{
                  width: kikoSize.roundAction,
                  height: kikoSize.roundAction,
                  borderRadius: kikoSize.roundAction / 2,
                  opacity: granted ? 1 : 0.5,
                }}
              >
                <Lightning
                  size={20}
                  color={torch ? onAccent : c.text}
                  weight={torch ? 'fill' : 'regular'}
                />
              </Pressable>
            </View>
          </>
        )}
      </View>
    </View>
  );
}
