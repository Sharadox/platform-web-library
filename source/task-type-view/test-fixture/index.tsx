import { TaskTypeView } from "@sharadox/platform-web-library/task-type-view";
import { testWorkConfiguration } from "@sharadox/platform-web-library/test-fixture/configuration-fixture";

/** Task types in Portuguese, without the configuration's words (the identifiers show). */
export default function TaskTypeViewFixture() {
  return (
    <TaskTypeView
      locale="pt"
      words={{}}
      configuration={Promise.resolve(testWorkConfiguration())}
      writable={Promise.resolve(true)}
      perform={async () => ({ result: null })}
    />
  );
}
