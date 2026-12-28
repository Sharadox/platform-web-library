import { TaskTemplateView } from "@sharadox/platform-web-library/task-template-view";
import {
  CONFIGURATION_FIXTURE_WORDS,
  testWorkConfiguration,
} from "@sharadox/platform-web-library/test-fixture/configuration-fixture";

/** Task templates, read-only. */
export default function TaskTemplateViewFixture() {
  return (
    <TaskTemplateView
      locale="en"
      words={CONFIGURATION_FIXTURE_WORDS}
      configuration={Promise.resolve(testWorkConfiguration())}
      writable={Promise.resolve(false)}
      perform={async () => ({ result: null })}
    />
  );
}
