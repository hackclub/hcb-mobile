import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useNavigation } from "expo-router";
import { useFocusEffect, useTheme } from "expo-router/react-navigation";
import { useCallback, useEffect, useState } from "react";
import {
  Animated,
  Platform,
  RefreshControl,
  ScrollView,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSWRConfig } from "swr";

import Button from "@/components/Button";
import AddToWalletSection from "@/components/cards/AddToWalletSection";
import CardActionButton from "@/components/cards/CardActionButton";
import CardDetails from "@/components/cards/CardDetails";
import CardDisplay from "@/components/cards/CardDisplay";
import CardError from "@/components/cards/CardError";
import CardLockBanner from "@/components/cards/CardLockBanner";
import CardSkeleton from "@/components/cards/CardSkeleton";
import CardTransactions from "@/components/cards/CardTransactions";
import ActivateCardModal from "@/components/cards/modals/ActivateCardModal";
import { ShareHeaderButton } from "@/components/ShareHeaderButton";
import { ListRow, ListSection } from "@/components/ui/List";
import useClient from "@/lib/client";
import useTransactions from "@/lib/organization/useTransactions";
import { CardPolicy } from "@/lib/policies";
import Card from "@/lib/types/Card";
import { OrganizationExpanded } from "@/lib/types/Organization";
import User from "@/lib/types/User";
import useAddToWallet from "@/lib/useAddToWallet";
import { useIsDark } from "@/lib/useColorScheme";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { useOffline } from "@/lib/useOffline";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import useStripeCardDetails from "@/lib/useStripeCardDetails";
import { palette } from "@/styles/theme";
import {
  handleActivate,
  handleBurnCard,
  toggleCardDetails,
  toggleCardFrozen,
} from "@/utils/cardActions";
import { getCardName } from "@/utils/cardHelpers";
import { useCardPattern } from "@/utils/cardPattern";
import * as Haptics from "@/utils/haptics";
import { shareUrl } from "@/utils/shareUrl";

export default function CardPage() {
  const { id: routeId, card: _card } = useLocalSearchParams<{
    id: string;
    card?: string;
  }>();
  const navigation = useNavigation();

  const paramCard = _card
    ? typeof _card === "string"
      ? JSON.parse(_card)
      : _card
    : undefined;

  const { colors: themeColors } = useTheme();
  const hcb = useClient();

  const id =
    paramCard?.id ?? (routeId.startsWith("crd_") ? routeId : `crd_${routeId}`);
  const {
    data: card,
    error: cardFetchError,
    mutate: mutateCard,
  } = useOfflineSWR<Card>(`cards/${id}?expand=last_frozen_by`, {
    onError: (err) => {
      console.error("Error fetching card", err, { context: { cardId: id } });
    },
  });
  const { data: user } = useOfflineSWR<User>(`user?expand=billing_address`);
  const organizationId =
    paramCard?.organization?.id || card?.organization?.id || null;
  const { data: organization } = useOfflineSWR<OrganizationExpanded>(
    organizationId ? `organizations/${organizationId}?expand=users` : null,
  );

  const {
    details,
    toggle: toggleDetailsRevealed,
    revealed: detailsRevealed,
    loading: detailsLoading,
  } = useStripeCardDetails(card?.id || "");

  const cardName = getCardName(card);
  const isCardholder = user?.id === card?.user?.id;
  const cardPolicy = card
    ? new CardPolicy(user ?? null, card, organization ?? null)
    : null;
  const isVirtualCard = card?.type === "virtual";
  const [refreshing, setRefreshing] = useState(false);
  const { isOnline } = useOffline();
  const cardError = cardFetchError
    ? "We couldn't load this card. Please try again."
    : !card && !isOnline
      ? "You're offline. This card will load when you're back online."
      : null;
  const fadeAnim = useState(new Animated.Value(0))[0];
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [errorDisplayReady, setErrorDisplayReady] = useState(false);
  const [showActivateModal, setShowActivateModal] = useState(false);
  const [last4, setLast4] = useState("");
  const [activating, setActivating] = useState(false);
  const [isBurningCard, setIsBurningCard] = useState(false);
  const isDark = useIsDark();
  const wallet = useAddToWallet(card?.id || "", {
    isVirtualCard: !!isVirtualCard,
    isCardholder: !!isCardholder,
  });
  const {
    setShowWalletModal,
    ableToAddToWallet,
    cardAddedToWallet,
    showWalletModal,
    refreshDigitalWallet,
  } = wallet;
  const { bottom: tabBarHeight } = useSafeAreaInsets();
  const headerInset = useHeaderInset();

  useEffect(() => {
    const timer = setTimeout(() => {
      setErrorDisplayReady(true);
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  useEffect(() => {
    navigation.setOptions({ title: cardName });
  }, [cardName, navigation]);

  useEffect(() => {
    if (!card) return;
    if (
      Platform.OS === "android" &&
      (card.status === "active" || card.status === "frozen")
    ) {
      navigation.setOptions({
        headerRight: () => (
          <View style={{ flexDirection: "row" }}>
            <ShareHeaderButton url={shareUrl.card(id)} />
            <TouchableOpacity
              onPress={() => setShowWalletModal(true)}
              accessibilityRole="button"
              accessibilityLabel="Add to wallet"
              style={{ padding: 8 }}
            >
              <Ionicons
                name="wallet-outline"
                size={24}
                color={themeColors.text}
              />
            </TouchableOpacity>
          </View>
        ),
      });
    } else {
      navigation.setOptions({
        headerRight: () => <ShareHeaderButton url={shareUrl.card(id)} />,
      });
    }
  }, [
    navigation,
    setShowWalletModal,
    ableToAddToWallet,
    cardAddedToWallet,
    isDark,
    themeColors.text,
    card,
    card?.status,
    id,
  ]);

  useEffect(() => {
    refreshDigitalWallet();
  }, [showWalletModal, refreshDigitalWallet]);

  useFocusEffect(
    useCallback(() => {
      if (!showWalletModal) {
        refreshDigitalWallet();
      }
    }, [refreshDigitalWallet, showWalletModal]),
  );

  const {
    transactions,
    isLoading: transactionsLoading,
    isLoadingMore,
    isReachingEnd,
    loadMore,
    error: transactionsError,
    mutate: mutateTransactions,
  } = useTransactions(id, "cards");

  const { mutate } = useSWRConfig();
  const [cardLoaded, setCardLoaded] = useState(false);

  const onSuccessfulStatusChange = (updatedStatus: string) => {
    setIsUpdatingStatus(false);

    const updatedCard = {
      ...card,
      status: updatedStatus,
    } as Card;

    mutateCard(updatedCard, { revalidate: true });

    mutate(
      "user/cards",
      (list: Card[] | undefined) =>
        list?.map((c) => (c.id === updatedCard.id ? updatedCard : c)),
      { revalidate: true },
    );

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await mutateCard();
      await mutateTransactions();
    } catch (err) {
      console.error("Refresh error", err, { context: { cardId: card?.id } });
    } finally {
      setRefreshing(false);
    }
  }, [mutateCard, card?.id, mutateTransactions]);

  // Only a load that worked may say there are no transactions.
  const transactionsMessage =
    transactions.length > 0
      ? null
      : !isOnline
        ? "You're offline. They'll load when you're back online."
        : transactionsError && errorDisplayReady
          ? "Pull down to try again."
          : null;

  const cardPattern = useCardPattern(card, !!isVirtualCard);
  const pattern = cardPattern?.pattern;
  const patternDimensions = cardPattern?.dimensions;

  const [cardDetailsLoading, setCardDetailsLoading] = useState(false);

  const canToggleDetails =
    isVirtualCard &&
    (card?.status as Card["status"]) !== "canceled" &&
    cardPolicy?.ephemeralKeys();

  const needsActivation = !isVirtualCard && card?.status === "inactive";
  const canActivate =
    needsActivation && isCardholder && !!cardPolicy?.activate();
  const canFreeze =
    !needsActivation && (cardPolicy?.freeze() || cardPolicy?.defrost());
  const canBurn = cardPolicy?.cancel();

  if (!card && !cardLoaded && !cardError) {
    return <CardSkeleton />;
  }

  return (
    <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          padding: 20,
          paddingTop: 20 + headerInset,
          paddingBottom: tabBarHeight + 20,
        }}
        showsVerticalScrollIndicator={false}
        scrollIndicatorInsets={{ bottom: tabBarHeight }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[palette.primary]}
            tintColor={palette.primary}
          />
        }
        onScroll={({ nativeEvent }) => {
          const { layoutMeasurement, contentOffset, contentSize } = nativeEvent;
          const paddingToBottom = 20;
          if (
            layoutMeasurement.height + contentOffset.y >=
            contentSize.height - paddingToBottom
          ) {
            if (!isReachingEnd && !isLoadingMore) {
              loadMore();
            }
          }
        }}
        scrollEventThrottle={400}
      >
        {cardError && (
          <CardError
            error={cardError}
            onRetry={isOnline ? onRefresh : undefined}
          />
        )}

        {isCardholder && (
          <CardLockBanner lockedOnly style={{ marginBottom: 20 }} />
        )}

        {card && (
          <CardDisplay
            card={card}
            details={details}
            onCardLoad={() => setCardLoaded(true)}
            pattern={pattern}
            patternDimensions={patternDimensions}
          />
        )}

        {canActivate && (
          <Button
            style={{ marginBottom: 24 }}
            onPress={() => setShowActivateModal(true)}
          >
            Activate card
          </Button>
        )}

        {card &&
          card.status !== "canceled" &&
          (canToggleDetails || canFreeze) && (
            <View style={{ flexDirection: "row", gap: 10, marginBottom: 24 }}>
              {canToggleDetails && (
                <CardActionButton
                  icon={detailsRevealed ? "private" : "view"}
                  label={detailsRevealed ? "Hide details" : "Show details"}
                  accessibilityLabel={
                    detailsRevealed ? "Hide card details" : "Show card details"
                  }
                  loading={detailsLoading || cardDetailsLoading}
                  onPress={() =>
                    toggleCardDetails(
                      detailsRevealed,
                      setCardDetailsLoading,
                      toggleDetailsRevealed,
                    )
                  }
                />
              )}
              {canFreeze && (
                <CardActionButton
                  icon="freeze"
                  label={card.status === "active" ? "Freeze" : "Defrost"}
                  loading={isUpdatingStatus}
                  onPress={() =>
                    toggleCardFrozen(
                      card,
                      setIsUpdatingStatus,
                      onSuccessfulStatusChange,
                      hcb,
                    )
                  }
                />
              )}
            </View>
          )}

        {isVirtualCard && (
          <AddToWalletSection
            {...wallet}
            user={user}
            cardNotCanceled={card?.status != "canceled"}
          />
        )}

        {card && (
          <CardDetails
            card={card}
            isCardholder={isCardholder}
            details={details}
            detailsRevealed={detailsRevealed}
            detailsLoading={detailsLoading || cardDetailsLoading}
            user={user}
          />
        )}

        {/* Above the transactions: they load as you scroll, so nothing below
            them stays put. */}
        {card && card.status !== "canceled" && canBurn && (
          <ListSection inset="icon" style={{ marginBottom: 28 }}>
            <ListRow
              icon="fire"
              title="Burn card"
              destructive
              loading={isBurningCard}
              onPress={() =>
                handleBurnCard(
                  card as Card,
                  setIsBurningCard,
                  () => mutateCard(),
                  hcb,
                )
              }
            />
          </ListSection>
        )}

        {(card || transactions.length > 0) && (
          <CardTransactions
            transactions={transactions}
            transactionsLoading={
              transactions.length === 0 &&
              (transactionsLoading || !!transactionsError)
            }
            transactionError={transactionsMessage}
            isLoadingMore={isLoadingMore || false}
            card={card as Card}
            _card={card as Card}
          />
        )}
      </ScrollView>

      <ActivateCardModal
        visible={showActivateModal}
        onClose={() => {
          setShowActivateModal(false);
          setLast4("");
        }}
        onActivate={() =>
          handleActivate(
            last4,
            setActivating,
            card as Card,
            setShowActivateModal,
            setLast4,
            hcb,
            onSuccessfulStatusChange,
          )
        }
        last4={last4}
        setLast4={setLast4}
        activating={activating}
      />
    </Animated.View>
  );
}
