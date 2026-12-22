import { LabelSheet } from "@sharadox/platform-web-library/label-sheet";

/** A job's three items' labels. */
export default function LabelSheetFixture() {
  return (
    <LabelSheet
      locale="en"
      siteAddress="https://platform.luispiresdecor.com"
      title="Labels · Job 2027-0012"
      labels={[
        { labelCode: "7K3M9QXZ", title: "2027-0012", subtitle: "Ferreira · Three-seat Chesterfield sofa" },
        { labelCode: "8P4N2RWT", title: "2027-0012", subtitle: "Ferreira · Armchair" },
        { labelCode: "9Q5R3SXV", title: "2027-0012", subtitle: "Ferreira · Footstool" },
      ]}
    />
  );
}
