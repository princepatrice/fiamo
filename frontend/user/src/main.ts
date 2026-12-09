import { bootstrapApplication } from "@angular/platform-browser";
import { App } from "./app/app";
import { appConfig } from "./app/app.config";
import { logError } from "./app/shared/helpers/logging/logger";

bootstrapApplication(App, appConfig).catch((error: unknown) =>
  logError("main", "browser bootstrap failed", { error: String(error) }),
);
