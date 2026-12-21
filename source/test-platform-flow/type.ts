import type { PlatformConfiguration } from "@sharadox/platform-web-library/platform-configuration/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";
import type { PlatformFlow, PlatformFlowInput } from "@sharadox/platform-web-library/platform-flow/type";
import type { PlatformMessage } from "@sharadox/platform-web-library/platform-message/type";
import type { TestPlatform } from "@sharadox/platform-web-library/test-platform/type";

/** How a test platform with its flow is made. */
export interface TestPlatformFlowInput {
  /** `EXAMPLE_PLATFORM_CONFIGURATION` unless told. */
  configuration?: PlatformConfiguration;
  /** The clock. */
  now?: () => Date;
  /** The flow's input (its messages are kept in `messages` besides). */
  flow?: Omit<PlatformFlowInput, "roleIds">;
}

/** A test platform with the configuration's Roles and work written, and its flow. */
export interface TestPlatformFlow {
  platform: TestPlatform;
  server: PlatformServer;
  flow: PlatformFlow;
  /** The Application's owner. */
  ownerAccountId: string;
  /** Each Role identifier's id in the account system. */
  roleIds: Readonly<Record<string, string>>;
  /** Every message the flow sent, in order. */
  messages: PlatformMessage[];
  close: () => Promise<void>;
}

/** An item of a test job: of a configured item type, a quantity and a unit price in minor units. */
export interface TestFlowItem {
  itemType: string;
  quantity: number;
  unitAmount: number;
}

/** A test job whose quotation is accepted, with its tasks made (the flow not yet told). */
export interface TestAcceptedJob {
  jobId: string;
  quotationId: string;
  clientPartyId: string;
  itemIds: string[];
  taskIds: string[];
}
