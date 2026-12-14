import "server-only";

// Public business information, not API secrets. Configure these before publication.
export const legalInformation = {
  operator: process.env.SIRAJ_LEGAL_OPERATOR?.trim() || "Siraj Orient",
  address: process.env.SIRAJ_LEGAL_ADDRESS?.trim() || "",
  privacyEmail: "contact@siraj-orient.com",
  supportEmail: "support@siraj-orient.com",
};
