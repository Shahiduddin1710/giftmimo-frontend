import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import WebView from 'react-native-webview';
import type {
  ShouldStartLoadRequest,
  WebViewErrorEvent,
  WebViewHttpErrorEvent,
  WebViewNavigation,
  WebViewOpenWindowEvent,
  WebViewProgressEvent,
} from 'react-native-webview/lib/WebViewTypes';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppText } from '@/components/ui/AppText';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { ErrorState } from '@/components/ui/StateViews';
import {
  getLegalDocument,
  getLegalDocumentByUrl,
  LEGAL_BASE_URL,
  LegalDocumentConfig,
  LegalDocumentType,
  replaceWithLegalDocument,
  resolveLegalDocumentType,
} from '@/config/legal';
import { useAuthStore } from '@/store/authStore';
import { useToastStore } from '@/store/toastStore';
import { safeBack } from '@/theme/navigation';
import { useAppTheme } from '@/theme/ThemeContext';
import { Spacing } from '@/theme/tokens';

interface ViewerErrorState {
  title: string;
  message: string;
}

interface LegalWebViewContentProps {
  initialDoc: LegalDocumentConfig;
  onBack: () => void;
}

function LegalWebViewContent({
  initialDoc,
  onBack,
}: LegalWebViewContentProps) {
  const theme = useAppTheme();
  const reducedMotion = useReducedMotion();
  const showToast = useToastStore((s) => s.showToast);

  const [activeType, setActiveType] = useState<LegalDocumentType>(initialDoc.type);
  const [isLoading, setIsLoading] = useState(true);
  const [loadProgress, setLoadProgress] = useState(0.15);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [errorState, setErrorState] = useState<ViewerErrorState | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const displayDoc = getLegalDocument(activeType);

  const erroredInLoadRef = useRef(false);
  const progressValue = useSharedValue(0.15);
  const progressOpacity = useSharedValue(1);

  useEffect(() => {
    const visible = isLoading && !errorState;
    const targetProgress = errorState ? 0 : isLoading ? loadProgress : 1;

    if (reducedMotion) {
      progressValue.value = targetProgress;
      progressOpacity.value = visible ? 1 : 0;
      return;
    }

    progressValue.value = withTiming(targetProgress, { duration: 180 });
    progressOpacity.value = withTiming(visible ? 1 : 0, { duration: 220 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [errorState, isLoading, loadProgress, reducedMotion]);

  const progressBarStyle = useAnimatedStyle(() => ({
    width: `${Math.round(Math.max(0, Math.min(1, progressValue.value)) * 100)}%`,
    opacity: progressOpacity.value,
  }));

  const handleRetry = useCallback(() => {
    erroredInLoadRef.current = false;
    setErrorState(null);
    setHasLoadedOnce(false);
    setIsLoading(true);
    setLoadProgress(0.15);
    setReloadKey((prev) => prev + 1);
  }, []);

  const handleLoadStart = useCallback(() => {
    erroredInLoadRef.current = false;
    setIsLoading(true);
    setLoadProgress(0.18);
  }, []);

  const handleLoadProgress = useCallback((event: WebViewProgressEvent) => {
    setLoadProgress(Math.max(0.18, event.nativeEvent.progress));
  }, []);

  const handleLoadEnd = useCallback(() => {
    setIsLoading(false);
    setLoadProgress(1);
    if (!erroredInLoadRef.current) {
      setHasLoadedOnce(true);
    }
  }, []);

  const handleError = useCallback((_event: WebViewErrorEvent) => {
    erroredInLoadRef.current = true;
    setIsLoading(false);
    setErrorState({
      title: 'Unable to load document',
      message:
        'Please check your internet connection and try again to view the official document.',
    });
  }, []);

  const handleHttpError = useCallback((event: WebViewHttpErrorEvent) => {
    const { statusCode } = event.nativeEvent;
    if (statusCode < 400) return;

    erroredInLoadRef.current = true;
    setIsLoading(false);
    setErrorState({
      title: statusCode >= 500 ? 'Page temporarily unavailable' : 'Document unavailable',
      message:
        statusCode >= 500
          ? 'The legal document server is temporarily unavailable. Please try again in a moment.'
          : 'This legal document could not be loaded right now. Please try again.',
    });
  }, []);

  const handleRenderProcessGone = useCallback(() => {
    erroredInLoadRef.current = true;
    setIsLoading(false);
    setErrorState({
      title: 'Page stopped responding',
      message: 'Tap Retry to reload this legal document.',
    });
  }, []);

  const evaluateNavigation = useCallback(
    (url: string, isUserClick: boolean, isTopFrame: boolean): boolean => {
      if (url === 'about:blank') {
        return true;
      }

      const matchedDoc = getLegalDocumentByUrl(url);
      if (matchedDoc) {
        if (isTopFrame) {
          setActiveType(matchedDoc.type);
        }
        return true;
      }

      try {
        const parsed = new URL(url);
        if (parsed.protocol === 'mailto:' || parsed.protocol === 'tel:') {
          if (isUserClick) {
            void Linking.canOpenURL(url)
              .then(async (supported) => {
                if (supported) {
                  await Linking.openURL(url);
                }
              })
              .catch(() => {});
          }
          return false;
        }

        if (parsed.protocol === 'https:' && parsed.origin !== LEGAL_BASE_URL) {
          if (isUserClick && isTopFrame) {
            void Linking.openURL(url).catch(() => {
              showToast('Could not open external link.', 'error');
            });
          }
          return false;
        }
      } catch {
        return false;
      }

      if (isUserClick && isTopFrame) {
        showToast('Only official GiftMimo legal documents can be viewed here.', 'info');
      }
      return false;
    },
    [showToast]
  );

  const handleShouldStartLoad = useCallback(
    (request: ShouldStartLoadRequest): boolean => {
      return evaluateNavigation(
        request.url,
        request.navigationType === 'click',
        request.isTopFrame !== false
      );
    },
    [evaluateNavigation]
  );

  const handleNavigationStateChange = useCallback(
    (navState: WebViewNavigation) => {
      if (!navState.url || navState.url === 'about:blank') return;

      const matchedDoc = getLegalDocumentByUrl(navState.url);
      if (matchedDoc) {
        setActiveType(matchedDoc.type);
        return;
      }

      setReloadKey((prev) => prev + 1);
      showToast('Only official GiftMimo legal documents can be viewed here.', 'info');
    },
    [showToast]
  );

  const handleOpenWindow = useCallback(
    (event: WebViewOpenWindowEvent) => {
      const targetUrl = event.nativeEvent.targetUrl;
      if (!targetUrl) return;

      const matchedDoc = getLegalDocumentByUrl(targetUrl);
      if (matchedDoc) {
        replaceWithLegalDocument(matchedDoc.type);
        return;
      }

      evaluateNavigation(targetUrl, true, true);
    },
    [evaluateNavigation]
  );

  return (
    <>
      <ScreenHeader title={displayDoc.title} bordered onBack={onBack} />
      <View style={[styles.webContainer, { backgroundColor: theme.background }]}>
        <View pointerEvents="none" style={styles.progressTrack}>
          <Animated.View
            style={[
              styles.progressFill,
              { backgroundColor: theme.primary },
              progressBarStyle,
            ]}
          />
        </View>

        <WebView
          key={`${initialDoc.url}-${reloadKey}`}
          source={{ uri: initialDoc.url }}
          style={[styles.webView, { backgroundColor: theme.background }]}
          containerStyle={[styles.webView, { backgroundColor: theme.background }]}
          javaScriptEnabled
          domStorageEnabled
          scrollEnabled
          nestedScrollEnabled
          showsVerticalScrollIndicator
          overScrollMode="content"
          bounces
          sharedCookiesEnabled={false}
          thirdPartyCookiesEnabled={false}
          allowFileAccess={false}
          allowUniversalAccessFromFileURLs={false}
          allowsBackForwardNavigationGestures={false}
          setSupportMultipleWindows={false}
          setBuiltInZoomControls={Platform.OS === 'android'}
          setDisplayZoomControls={false}
          onLoadStart={handleLoadStart}
          onLoadProgress={handleLoadProgress}
          onLoadEnd={handleLoadEnd}
          onError={handleError}
          onHttpError={handleHttpError}
          onRenderProcessGone={handleRenderProcessGone}
          onShouldStartLoadWithRequest={handleShouldStartLoad}
          onNavigationStateChange={handleNavigationStateChange}
          onOpenWindow={handleOpenWindow}
          renderError={() => (
            <View style={[styles.webView, { backgroundColor: theme.background }]} />
          )}
        />

        {!hasLoadedOnce && isLoading && !errorState ? (
          <View
            pointerEvents="none"
            style={[styles.stateOverlay, { backgroundColor: theme.background }]}
          >
            <ActivityIndicator size="large" color={theme.primary} />
            <AppText variant="bodyMd" color={theme.onSurfaceVariant}>
              Loading {initialDoc.title}...
            </AppText>
          </View>
        ) : null}

        {errorState ? (
          <View style={[styles.stateOverlay, { backgroundColor: theme.background }]}>
            <ErrorState
              title={errorState.title}
              message={errorState.message}
              retryLabel="Retry"
              onRetry={handleRetry}
            />
          </View>
        ) : null}
      </View>
    </>
  );
}

export default function LegalDocumentScreen() {
  const theme = useAppTheme();
  const status = useAuthStore((s) => s.status);
  const { type } = useLocalSearchParams<{ type?: string | string[] }>();

  const resolvedType = resolveLegalDocumentType(type);
  const initialDoc = resolvedType ? getLegalDocument(resolvedType) : null;

  const handleBack = useCallback(() => {
    const fallback = status === 'authenticated' ? '/(tabs)/home' : '/(auth)/welcome';
    safeBack(fallback);
  }, [status]);

  return (
    <ScreenContainer>
      {!initialDoc || !resolvedType ? (
        <>
          <ScreenHeader title="Legal" bordered onBack={handleBack} />
          <View style={[styles.stateOverlay, { backgroundColor: theme.background }]}>
            <ErrorState
              title="Document unavailable"
              message="The requested legal document could not be found."
              retryLabel="Go back"
              onRetry={handleBack}
            />
          </View>
        </>
      ) : (
        <LegalWebViewContent
          key={resolvedType}
          initialDoc={initialDoc}
          onBack={handleBack}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  webContainer: {
    flex: 1,
  },
  webView: {
    flex: 1,
  },
  progressTrack: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 2,
    height: 2.5,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
  },
  stateOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.pageMargin,
    gap: Spacing.md,
  },
});
