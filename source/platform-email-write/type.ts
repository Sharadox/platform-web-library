import type { EmailRow } from "@sharadox/email-web-library/email-layout/type";
import type { InlineImage } from "@sharadox/email-web-library/email-message/type";
import type {
  EmailValues,
  PlatformEmailIdentifier,
  PlatformStaffIdentifier,
} from "@sharadox/platform-web-library/email-words/type";

/** What one email says: which, in what language, its values, its rows and where its action row leads. */
export interface PlatformEmailInput {
  identifier: PlatformEmailIdentifier | PlatformStaffIdentifier;
  locale: string;
  values: Omit<EmailValues, "company">;
  rows?: readonly EmailRow[];
  /** The page its action row opens (with its `?link=` token when it has one). */
  address?: string;
  /** Whether the person may turn it off (reminders, the review request): its foot says how. */
  optional?: boolean;
}

/** An email written in the company's look, ready for its recipient and attachments. */
export interface PlatformEmail {
  subject: string;
  html: string;
  text: string;
  inlineImages: InlineImage[];
}
