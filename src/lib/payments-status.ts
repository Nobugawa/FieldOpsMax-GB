export type ProcessorStatus = {
  configured: boolean;
  testMode: boolean;
  message: string;
  publishableKey: string | null;
};

export function publishableTestKey(value: unknown): string | null {
  return typeof value === "string" && value.startsWith("pk_test_") ? value : null;
}

export function interpretCheckoutStatus(result: { data: unknown; error: { message: string } | null }): ProcessorStatus {
  if (result.error) {
    return { configured: false, testMode: false, message: "Payments not set up", publishableKey: null };
  }
  const data = result.data && typeof result.data === "object" ? result.data as Record<string, unknown> : {};
  const publishableKey = publishableTestKey(data.publishableKey);
  if (data.configured !== true) {
    return {
      configured: false,
      testMode: false,
      message: typeof data.message === "string" ? data.message : "Payments not set up",
      publishableKey,
    };
  }
  return { configured: true, testMode: data.testMode === true, message: "", publishableKey };
}

export const SQUARE_STATUS: ProcessorStatus = {
  configured: false,
  testMode: false,
  message: "Square is not connected.",
  publishableKey: null,
};

/** Stripe Connect later. A brand can name a connected account and an application fee.
 *  This build always charges the platform test account, so both fields stay empty. */
export type ProcessorAccount = {
  processor: "stripe" | "square";
  stripeAccountId: string | null;
  applicationFeeCents: number | null;
};

export function processorAccount(processor: "stripe" | "square" = "stripe"): ProcessorAccount {
  return { processor, stripeAccountId: null, applicationFeeCents: null };
}
