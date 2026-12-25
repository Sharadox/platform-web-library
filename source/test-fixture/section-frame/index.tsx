import { screen } from "@testing-library/react";
import { Section } from "@sharadox/interface-web-library/section";
import type { ReactNode } from "react";

/**
 * A screen piece inside a page section, as an area's page draws it (its `PlatformSection`): where its Add goes.
 *
 * @example
 * await renderJob(inSection(<JobApprovalSection … />));
 * expect(sectionHead().contains(screen.getByRole("button", { name: "Add Approval" }))).toBe(true);
 */
export function inSection(content: ReactNode) {
  return (
    <Section title="The Section" description="What the section holds.">
      {content}
    </Section>
  );
}

/** The heading row of the section `inSection` draws. */
export const sectionHead = () => screen.getByRole("heading", { name: "The Section" }).closest("header")!;
