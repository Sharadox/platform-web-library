/** What `preparePlatform` answers. */
export interface PlatformPrepared {
  /** The platform's Application in the account system. */
  applicationId: string;
  /** The owner of the platform's Application (its parent's owner), given the configuration's `ownerRoles`. */
  ownerAccountId: string;
  /** Every Role's id by its identifier: the configuration's Roles and its Index Role (`<rolePrefix>-index`). */
  roleIds: Record<string, string>;
  /** Whether the development seed was written this time (never on `index`). */
  seeded: boolean;
}
