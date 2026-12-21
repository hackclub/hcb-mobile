import { router } from "expo-router";
import { HTTPError, KyInstance } from "ky";

import { parseApiError, showAlert } from "../lib/alertUtils";
import Card from "../lib/types/Card";
import GrantCard from "../lib/types/GrantCard";
import User from "../lib/types/User";

import { validateFields } from "./cardHelpers";
import { renderMoney } from "./format";
import * as Haptics from "./haptics";

import { toast } from "@/lib/toast";
import { parseAmountCents } from "@/utils/amount";

export const toggleCardFrozen = (
  card: Card,
  setIsUpdatingStatus: (isUpdatingStatus: boolean) => void,
  onSuccessfulStatusChange: (newStatus: string) => void,
  hcb: KyInstance,
) => {
  if (!card || !card.id) {
    showAlert("Error", "Cannot update card status. Please try again.");
    return;
  }

  const newStatus = card.status === "active" ? "frozen" : "active";

  const updateStatus = () => {
    setIsUpdatingStatus(true);
    hcb
      .patch(`cards/${card.id}`, {
        json: { status: newStatus },
      })
      .then(() => {
        onSuccessfulStatusChange(newStatus);
      })
      .catch((err) => {
        console.error("Error updating card status", err, {
          cardId: card.id,
          newStatus,
        });
        setIsUpdatingStatus(false);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        showAlert(
          "Error",
          "Failed to update card status. Please try again later.",
          [{ text: "OK" }],
        );
      });
  };

  if (newStatus === "active") {
    updateStatus();
    return;
  }

  showAlert(
    "Freeze this card?",
    "Purchases on this card will be declined until it's defrosted.",
    [
      { text: "Cancel", style: "cancel" },
      { text: "Freeze Card", onPress: updateStatus },
    ],
  );
};

export const toggleCardDetails = async (
  detailsRevealed: boolean,
  setCardDetailsLoading: (isLoading: boolean) => void,
  toggleDetailsRevealed: () => void,
) => {
  const willReveal = !detailsRevealed;
  if (willReveal) {
    setCardDetailsLoading(true);
  }
  await toggleDetailsRevealed();
  if (willReveal) {
    setTimeout(() => setCardDetailsLoading(false), 800);
  } else {
    setCardDetailsLoading(false);
  }
};

export const handleTopup = async (
  topupAmount: string,
  card: Card,
  grantId: string,
  setIsToppingUp: (isToppingUp: boolean) => void,
  setTopupAmount: (topupAmount: string) => void,
  setShowTopupModal: (showTopupModal: boolean) => void,
  mutate: (key: string) => Promise<unknown>,
  hcb: KyInstance,
) => {
  if (!topupAmount || !card) return;

  const amountCents = parseAmountCents(topupAmount);
  if (!amountCents) {
    showAlert("Invalid Amount", "Please enter a valid amount greater than 0.");
    return;
  }

  setIsToppingUp(true);
  try {
    await hcb.post(`card_grants/${grantId}/topup`, {
      json: { amount_cents: amountCents },
    });

    setTopupAmount("");
    setShowTopupModal(false);
    mutate(`cards/${card.id}`);
    mutate(`card_grants/${grantId}`);
    mutate("user/cards");
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch (error) {
    console.error("Topup error", error, {
      cardId: card.id,
      amount: topupAmount,
    });
    showAlert("Error", "Failed to top up card. Please try again.");
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  } finally {
    setIsToppingUp(false);
  }
};

export const handleWithdraw = async (
  withdrawAmount: string,
  card: Card,
  grantId: string,
  setIsWithdrawing: (isWithdrawing: boolean) => void,
  setWithdrawAmount: (withdrawAmount: string) => void,
  setShowWithdrawModal: (showWithdrawModal: boolean) => void,
  mutate: (key: string) => Promise<unknown>,
  hcb: KyInstance,
) => {
  if (!withdrawAmount || !card) return;

  const amountCents = parseAmountCents(withdrawAmount);
  if (!amountCents) {
    showAlert("Invalid Amount", "Please enter a valid amount greater than 0.");
    return;
  }

  setIsWithdrawing(true);
  try {
    await hcb.post(`card_grants/${grantId}/withdraw`, {
      json: { amount_cents: amountCents },
    });

    setWithdrawAmount("");
    setShowWithdrawModal(false);
    mutate(`cards/${card.id}`);
    mutate(`card_grants/${grantId}`);
    mutate("user/cards");
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch (error) {
    console.error("Withdraw error", error, {
      cardId: card.id,
      amount: withdrawAmount,
    });
    showAlert("Error", "Failed to withdraw from grant. Please try again.");
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  } finally {
    setIsWithdrawing(false);
  }
};

export const handleSetPurpose = async (
  card: Card,
  setIsSettingPurpose: (isSettingPurpose: boolean) => void,
  setPurposeText: (purposeText: string) => void,
  setShowPurposeModal: (showPurposeModal: boolean) => void,
  mutate: (key: string) => Promise<unknown>,
  hcb: KyInstance,
  grantId: string,
  purposeText: string,
) => {
  if (!card) return;

  setIsSettingPurpose(true);
  try {
    await hcb.patch(`card_grants/${grantId}`, {
      json: { purpose: purposeText },
    });

    setPurposeText("");
    setShowPurposeModal(false);
    mutate(`cards/${card.id}`);
    mutate(`card_grants/${grantId}`);
    mutate("user/cards");
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch (error) {
    console.error("Set purpose error", error, {
      cardId: card.id,
      purpose: purposeText,
    });
    showAlert("Error", "Failed to set purpose. Please try again.");
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  } finally {
    setIsSettingPurpose(false);
  }
};

export const handleOneTimeUse = async (
  card: Card,
  setIsOneTimeUse: (isOneTimeUse: boolean) => void,
  mutate: (key: string) => Promise<unknown>,
  hcb: KyInstance,
  grantId: string,
  grantCard: GrantCard,
) => {
  if (!card) return;
  setIsOneTimeUse(true);
  try {
    await hcb.patch(`card_grants/${grantId}`, {
      json: { one_time_use: !grantCard.one_time_use },
    });
    mutate(`card_grants/${grantId}`);
    mutate("user/cards");
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    toast.show({
      title: grantCard.one_time_use
        ? "One time use disabled"
        : "One time use enabled",
      type: "success",
    });
  } catch (error) {
    console.error("One time use error", await parseApiError(error), {
      cardId: card?.id || grantCard?.card_id,
    });
    showAlert("Error", "Failed to set one time use. Please try again.");
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  } finally {
    setIsOneTimeUse(false);
  }
};

export const returnGrant = async (
  card: Card,
  isCardholder: boolean,
  grantCard: GrantCard,
  setIsReturningGrant: (isReturningGrant: boolean) => void,
  mutate: (key: string) => Promise<unknown>,
  hcb: KyInstance,
  grantId: string,
) => {
  if (!card || !card.id) {
    showAlert("Error", "Cannot update card status. Please try again.");
    return;
  }
  showAlert(
    `${!isCardholder ? "Cancel and return" : "Return"} ${renderMoney(
      grantCard.amount_cents - (card?.total_spent_cents ?? 0),
    )} to ${card.organization.name}?`,
    "Caution, returning this grant will render it unusable.",
    [
      {
        text: "Cancel",
        style: "cancel",
      },
      {
        text: "I understand",
        style: "destructive",
        onPress: async () => {
          try {
            setIsReturningGrant(true);
            await hcb.post(
              `card_grants/${grantId || grantCard.grant_id}/cancel`,
            );
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            await mutate("user/cards");
            router.back();
          } catch (err) {
            console.error("Error returning grant", err, {
              cardId: card.id,
            });
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            showAlert(
              "Error",
              "Failed to return grant. Please try again later.",
              [{ text: "OK" }],
            );
          } finally {
            setIsReturningGrant(false);
          }
        },
      },
    ],
  );
};

export const handleBurnCard = async (
  card: Card,
  setIsBurningCard: (isBurningCard: boolean) => void,
  mutate: (key: string) => Promise<unknown>,
  hcb: KyInstance,
) => {
  if (!card) return;

  showAlert(
    "Are you sure you want to do this?",
    "Unlike freezing a card, this can't be reversed.",
    [
      {
        text: "Cancel",
        style: "cancel",
      },
      {
        text: "Burn Card",
        style: "destructive",
        onPress: async () => {
          setIsBurningCard(true);
          try {
            await hcb.post(`cards/${card.id}/cancel`);
            mutate(`cards/${card.id}`);
            mutate("user/cards");
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            toast.show({
              title: "Card burned",
              type: "success",
            });
          } catch (error) {
            console.error("Burn card error", error, { cardId: card.id });
            showAlert("Error", "Failed to burn card. Please try again.");
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          } finally {
            setIsBurningCard(false);
          }
        },
      },
    ],
  );
};

export const handleActivate = async (
  last4: string,
  setActivating: (activating: boolean) => void,
  card: Card,
  setShowActivateModal: (showActivateModal: boolean) => void,
  setLast4: (last4: string) => void,
  hcb: KyInstance,
  onSuccessfulStatusChange: (status: string) => void,
) => {
  if (!last4 || last4.length !== 4) {
    showAlert("Error", "Please enter the last 4 digits of your card");
    return;
  }

  setActivating(true);
  try {
    const response = await hcb.patch(`cards/${card?.id}`, {
      json: { status: "active", last4 },
    });

    if (response.ok) {
      onSuccessfulStatusChange("active");
      setShowActivateModal(false);
      setLast4("");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      const data = (await response.json()) as { error?: string };
      showAlert("Error", data.error || "Failed to activate card");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  } catch (err) {
    console.error("Error activating card", err, { cardId: card?.id });
    let message = "Failed to activate card. Please try again later.";
    // HCB explains a rejected activation, such as wrong digits, in `error`.
    if (err instanceof HTTPError && err.response.status === 422) {
      const data = (await err.response.json().catch(() => null)) as {
        error?: string;
      } | null;
      message = data?.error || message;
    }
    showAlert("Error", message);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  } finally {
    setActivating(false);
  }
};

export const handleCreateCard = async (
  organizationId: string,
  cardType: string,
  shippingName: string,
  city: string,
  addressLine1: string,
  addressLine2: string,
  zipCode: string,
  stateProvince: string,
  cardDesignId: number | null,
  hcb: KyInstance,
  user: User,
  setIsLoading: (isLoading: boolean) => void,
) => {
  if (
    !validateFields(
      organizationId,
      cardType,
      shippingName,
      addressLine1,
      city,
      stateProvince,
      zipCode,
    )
  )
    return;

  setIsLoading(true);
  try {
    const response = await hcb.post("cards", {
      json: {
        card: {
          organization_id: organizationId,
          card_type: cardType === "plastic" ? "physical" : "virtual",
          ...(cardType === "plastic" && {
            shipping_name: shippingName,
            shipping_address_city: city,
            shipping_address_line1: addressLine1,
            shipping_address_line2: addressLine2,
            shipping_address_postal_code: zipCode,
            shipping_address_state: stateProvince,
            shipping_address_country: "US",
            // HCB uses its default design when this is null.
            card_personalization_design_id: cardDesignId,
          }),
        },
      },
    });

    if (response.ok) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      toast.show({
        type: "success",
        title: "Card created!",
        message: "Your card has been created successfully.",
      });
      router.back();
    } else {
      const data = (await response.json()) as { error?: string };
      console.log(data);
      showAlert("Error", data.error || "Failed to create card");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  } catch (err) {
    console.error(
      "Error creating card:",
      (err as { response?: unknown })?.response ?? err,
    );
    showAlert(
      "Error",
      await parseApiError(
        err,
        "Failed to create card. Please try again later.",
      ),
    );
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  } finally {
    setIsLoading(false);
  }
};
