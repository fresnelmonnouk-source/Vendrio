# Phase 1 — Plan de test des écrans d'authentification (Vendrio)

Branche `feat/refonte-stitch`. Rédigé par Nadia (QA). Aucun cas ci-dessous n'a encore été exécuté sur émulateur : c'est un plan.

## 0. Prérequis et outillage

**Tests automatisés : actuellement BLOQUÉS.** `npx jest components/ui` échoue avant tout test :
```
Validation Error: An unknown error occurred in jest-expo:
The React Native Jest preset that jest-expo relies on has moved to a separate package.
To migrate, please install "@react-native/jest-preset" to fulfill jest-expo's peer dependency.
  at jest-expo/jest-preset.js:16:13
```
Cause : `jest-expo@56` a `@react-native/jest-preset@0.85.3` en peer dependency ; il n'est pas dans `package.json` ni dans `node_modules/@react-native/`.

**À installer (décision Kody/Fresnel)** : `npm i -D @react-native/jest-preset@0.85.3` (aligné sur react-native 0.85.3). Ensuite : déclarer `react-test-renderer@19.2.3` en devDependency (présent en node_modules mais non déclaré, donc fragile) ; optionnellement `@testing-library/react-native` (non installé ; `@testing-library/jest-dom` et `user-event` présents sont pour le DOM, inutilisables ici).

Risques attendus après installation (à vérifier, non testés) : NativeWind (`jsxImportSource: 'nativewind'` + `nativewind/babel`) en jest peut exiger un mock de `react-native-css-interop` ; `react-native-worklets/plugin` dans babel.config.js peut demander des mocks reanimated/worklets ; `AsyncStorage` à mocker (`@react-native-async-storage/async-storage/jest/async-storage-mock`) pour `themeStore` ; `jest.config.js` n'a pas de `setupFiles` : à ajouter si ces erreurs apparaissent.

Tests écrits (prêts, non exécutés) : `components/ui/__tests__/ui-kit.test.tsx` (Button, Input, StepBar, via react-test-renderer).

**Émulateur (Pixel_Fold, Expo Go / dev-client)** — commandes de base :
- Capture : `adb exec-out screencap -p > shot.png`
- Hiérarchie : `adb shell uiautomator dump /sdcard/ui.xml && adb pull /sdcard/ui.xml` (chercher `content-desc`, `text`, `bounds`, `clickable`, `enabled`)
- Saisie : `adb shell input text "abc"` (espace = `%s`), tap : `adb shell input tap X Y`, retour : `adb shell input keyevent 4`
- Réseau coupé : `adb shell svc wifi disable; adb shell svc data disable` (réactiver avec `enable`)
- Thème : l'app a son propre `themeStore` (sombre par défaut) : tester via le réglage in-app ; `adb shell cmd uimode night yes|no` sert seulement si le thème suit le système.
- Texte agrandi : `adb shell settings put system font_scale 1.3` (retour : `1.0`)
- Réduire animations : `adb shell settings put global animator_duration_scale 0` (+ `transition_animation_scale 0`, `window_animation_scale 0`) ; vérifier que Reanimated respecte `ReduceMotion`.
- Tailles d'écran : `adb shell wm size 320x568` (très petit) / `1080x2400` / `wm size reset` ; densité : `adb shell wm density 480`. Pixel Fold : AVD plié (façade) puis déplié via les contrôles de pose de l'émulateur.
- Clavier : `adb shell dumpsys input_method | grep mInputShown` ; un champ masqué = `bounds` du champ (uiautomator) dont le bas dépasse le haut du clavier.
- TalkBack : `adb shell settings put secure enabled_accessibility_services com.google.android.marvin.talkback/com.google.android.marvin.talkback.TalkBackService` ; ou vérifier `content-desc` dans uiautomator.
- Logs : `adb logcat *:E ReactNativeJS:V` après chaque écran (aucun red-box/erreur JS).

**Matrice transverse (à rejouer pour CHAQUE écran)** :
| Axe | Valeurs |
|---|---|
| Thème | sombre (défaut) / clair |
| Écran | 320x568 / Pixel standard / Pixel Fold plié / déplié |
| Texte | fontScale 1.0 / 1.3 |
| Animations | normales / réduites |
| Lecteur d'écran | TalkBack activé |
| Réseau | OK / coupé / lent |

Critères communs : pas de texte tronqué ni de bouton hors écran à fontScale 1.3 (défilement possible) ; contraste lisible dans les 2 thèmes ; zone tactile >= 48 dp ; focus clavier ne masque jamais le champ actif ni le bouton principal ; chaque contrôle interactif a un `content-desc` non vide ; aucune erreur dans logcat.

## 1. Cas communs à tous les écrans à formulaire

| ID | Cas | Étapes | Attendu | Observation |
|---|---|---|---|---|
| C1 | Clavier ne masque pas le champ actif | Taper dans le dernier champ sur 320x568 | Champ et bouton restent atteignables (scroll auto ou KeyboardAvoiding) | uiautomator : bounds du champ au-dessus du clavier ; screencap |
| C2 | Double tap sur le bouton principal | 2 taps rapides | 1 seule requête ; bouton `enabled=false`/busy pendant `loading` | logcat ; uiautomator `enabled="false"` |
| C3 | Réseau coupé | Couper wifi+data, soumettre | Message d'erreur clair (pas de spinner infini, pas de crash), bouton réactivé | screencap + logcat |
| C4 | Retour matériel | `keyevent 4` | Navigation cohérente, pas de boucle vers splash | écran affiché |
| C5 | Rotation / pli | Plier/déplier en cours de saisie | Valeurs conservées, mise en page adaptée | uiautomator `text` des champs |
| C6 | Lecteur d'écran | TalkBack, parcours | Ordre logique ; bouton annoncé « bouton » ; état désactivé/occupé annoncé ; erreur annoncée | `content-desc`, TalkBack |
| C7 | Réduire animations | animator scale 0 | Écran utilisable, aucun contenu resté invisible (opacité 0) | screencap |
| C8 | Texte 1.3 | font_scale 1.3 | Pas de chevauchement label/champ ; label du Button non coupé (h56) ; texte saisi non rogné (h54) | screencap |

## 2. Plan écran par écran

### 2.1 Splash (`app/(auth)/splash.tsx`) -> `/onboarding`
- Nominal : lancement à froid -> animation -> `router.replace('/onboarding')` (l.53). Retour matériel = quitte l'app.
- Thème : fond cohérent avec `themeStore` (pas de flash blanc ; hydratation avant rendu).
- Réduire animations : splash non bloqué, durée bornée.
- Utilisateur déjà connecté : ne passe pas par onboarding (vérifier `app/index.tsx` / `_layout.tsx`).
- Réseau coupé : le splash ne dépend pas du réseau.
- Petit écran / pliable : logo centré, non rogné.

### 2.2 Onboarding 1/2/3
- Nominal : Suivant -> `push('/onboarding2')` -> `push('/onboarding3')` -> `replace('/login')` (onboarding3:85).
- Retour matériel : 3 -> 2 -> 1.
- Double tap sur Suivant : ne doit pas empiler deux `onboarding2`.
- fontScale 1.3 / 320x568 : titre + CTA atteignables.
- Illustrations : label ou `accessible={false}` si décoratives.

### 2.3 Login (`login.tsx`)
- Nominal : email+mot de passe valides -> `replace('/accueil')` (l.36). Retour ne revient pas au login.
- Erreurs : identifiants faux -> message, champs conservés, bouton réactivé ; email invalide (`abc`, `a@b`, espaces, majuscules) -> message de format, aucun appel réseau ; champs vides -> messages ; réseau coupé (C3) ; double tap (C2).
- Mot de passe : Afficher/Masquer, valeur conservée.
- Liens : « Mot de passe oublié » -> `push('/forgot-password')` ; « Créer un compte » -> `replace('/register/step-1')`.
- Clavier : C1 ; `autoCapitalize="none"`, `keyboardType="email-address"`, autofill.
- Unicode / espaces de fin dans le mot de passe acceptés tels quels (pas de trim).
- Thème : bordure focus accent, erreur `v-danger` lisible en clair ET sombre.

### 2.4 Mot de passe oublié (`forgot-password.tsx`)
- Nominal : email valide -> `router.push({...verify-recovery...})` (l.32) avec l'email en paramètre.
- Erreurs : email invalide ; email inconnu (ne doit pas révéler l'existence du compte) ; réseau coupé ; double tap = un seul e-mail ; 429 message lisible.
- « Retour » -> `replace('/login')` (l.108).

### 2.5 Vérification de récupération (`verify-recovery.tsx`) -> `/reset-password`
- Nominal : OTP correct -> `replace('/reset-password')` (l.76).
- Erreurs : OTP erroné -> message, pas de navigation ; OTP expiré -> message « expiré » + « renvoyer » ; OTP trop court / non numérique ; collage d'un code 6 chiffres ; renvoi : compte à rebours, double tap = 1 envoi ; réseau coupé.
- Accès sans paramètre email (restauration d'état) : pas de crash.
- Clavier numérique ; cases OTP non masquées ; TalkBack : chaque case annoncée.

### 2.6 Réinitialisation (`reset-password.tsx`) -> `/login`
- Nominal : mot de passe valide + confirmation identique -> `replace('/login')` (l.43) ; retour ne revient pas ici.
- Erreurs : mot de passe faible (règle du projet) -> message précis ; confirmation différente ; champs vides ; session de récupération expirée ; réseau coupé ; double tap.
- Afficher/Masquer indépendant sur chaque champ.
- Lien Retour -> `replace('/login')` (l.133).

### 2.7 Vérification e-mail (`verify-email.tsx`) -> `/accueil`
- Nominal : bouton -> `replace('/accueil')` (l.25).
- Vérifier la règle produit : peut-on continuer sans e-mail vérifié ? Si l'écran saisit un code : cas OTP comme 2.5.
- Retour matériel, thème, TalkBack.

### 2.8 Inscription 3 étapes (`register/step-1`, `step-2`, `step-2b`, `step-3`)
- StepBar : 1/3, 2/3, 3/3 (segments actifs = étape ; texte `n/3`). step-2b est une sous-étape : la barre doit rester à 2/3 (à confirmer).
- Nominal : step-1 -> `push('/register/step-2')` (l.147) -> `push('/register/step-2b')` (step-2:51) -> `push('/register/step-3')` (2b:86 et « Passer » 2b:118) -> `replace('/accueil')` (step-3:141).
- Erreurs étape 1 : email invalide / déjà utilisé, mot de passe faible, confirmation différente, champs vides, noms Unicode (`N'Diaye`, `Aïcha`), très long.
- Retour matériel : données conservées ; retour depuis step-1 -> login.
- Étape 3 : données manquantes -> `replace('/register/step-1')` (l.90, l.149) sans crash.
- Double tap « Terminer » = 1 seul compte ; réseau coupé en fin d'inscription : message, pas de compte fantôme, réessai possible.
- Pliable : plier/déplier en étape 2 conserve l'état.
- Voir R1 (TDZ).

## 3. Suivi d'exécution
Pour chaque écran 2.1 à 2.8 : thème (sombre/clair) x écran (320x568 / standard / Fold plié / déplié) x fontScale (1.0 / 1.3) x TalkBack x animations réduites -> statut à cocher à l'exécution.

## 4. Tests de régression à demander (Kody les applique ; chacun doit ÉCHOUER sans le fix)

### R1 — Bug TDZ d'inscription (corrigé en phase B)
Symptôme : `ReferenceError: Cannot access 'X' before initialization` à l'ouverture de `register/step-*` (const utilisée par un effet/handler avant sa déclaration).
- R1a (auto, après installation du jest-preset) : le rendu de chaque `register/step-1|2|2b|3` ne lève pas d'exception.
  ```tsx
  jest.mock('expo-router', () => ({
    router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
    useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }),
    useLocalSearchParams: () => ({}),
  }));
  it.each(['step-1', 'step-2', 'step-2b', 'step-3'])('%s se monte sans ReferenceError', (s) => {
    const Screen = require(`../../app/(auth)/register/${s}`).default;
    expect(() => act(() => { TestRenderer.create(<Screen />); })).not.toThrow();
  });
  ```
  (mocks supplémentaires probables : client supabase, stores, reanimated.)
- R1b (émulateur) : ouvrir step-1 et taper « Continuer » à vide ; ouvrir step-3 directement ; logcat `ReactNativeJS:E` ne doit contenir aucun `before initialization`.
- R1c (statique, sans dépendance) : `npx tsc --noEmit` (erreur TS2448 « used before its declaration ») ; ESLint `no-use-before-define` avec `variables: true` sur `app/(auth)/register`.

### R2 — Navigation identique à avant la refonte
Un test par transition : mocker `expo-router`, déclencher `onPress`, asserter méthode ET cible (push vs replace change le comportement du bouton Retour).
| Écran | Action | Attendu |
|---|---|---|
| splash | fin d'animation | `replace('/onboarding')` |
| onboarding | Suivant | `push('/onboarding2')` |
| onboarding2 | Suivant | `push('/onboarding3')` |
| onboarding3 | Commencer | `replace('/login')` |
| login | connexion OK | `replace('/accueil')` |
| login | Mot de passe oublié | `push('/forgot-password')` |
| login | Créer un compte | `replace('/register/step-1')` |
| forgot-password | envoi OK | `push({pathname: verify-recovery, params: {email...}})` (valider le pathname exact dans la source) |
| forgot-password | Retour | `replace('/login')` |
| verify-recovery | code OK | `replace('/reset-password')` |
| reset-password | succès / Retour | `replace('/login')` |
| verify-email | continuer | `replace('/accueil')` |
| register/step-1 | Continuer valide | `push('/register/step-2')` |
| step-2 | choix | `push('/register/step-2b')` |
| step-2b | Continuer / Passer | `push('/register/step-3')` |
| step-3 | succès | `replace('/accueil')` ; données manquantes : `replace('/register/step-1')` |

Contre-tests négatifs : champ invalide ou `loading=true` -> aucune navigation.
Contrôle statique immédiat : `grep -rn "router\.\(push\|replace\)" app/(auth)` — la liste de ce tableau est la référence « avant » (relevée sur le code actuel, mélange possible avec des écrans déjà refondus : à comparer avec le dernier commit avant la refonte).

### R3 — Kit UI et thème
Tests déjà écrits : Button désactivé+busy pendant `loading` ; Input bascule Afficher/Masquer + libellés a11y ; Input affiche `error` ; StepBar N segments actifs.
À ajouter : rendu en thème clair (`useThemeStore.setState({theme:'light'})`) ; `themeStore.hydrate()` avec valeur invalide garde 'dark' ; `hydrate()` avec AsyncStorage qui rejette -> `hydrated: true` quand même.

### R4 — Lacunes d'accessibilité du kit (constat par lecture du code ; corriger puis tester)
- `Input` : le `TextInput` n'a ni `accessibilityLabel` ni lien avec le `label` visuel -> TalkBack n'annonce que placeholder/valeur. Demander `accessibilityLabel={label}`.
- `Input` : l'erreur n'est pas une live region (`accessibilityLiveRegion="polite"`) -> non annoncée.
- `Button small` = 44 dp < 48 dp recommandé Android.
- `Input` password : zone du bouton Afficher/Masquer = texte + hitSlop 10, à mesurer >= 48 dp ; `password` devrait aussi forcer `autoCapitalize="none"` et `autoCorrect={false}`.
- Hauteurs fixes `h-[54px]` / `h-[56px]` : à fontScale 1.3 risque de rognage -> vérifier (C8), envisager `min-h`.
- `StepBar` : aucun `accessibilityLabel` (« Étape 2 sur 3 »).
