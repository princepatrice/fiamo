import {
  BootstrapContext,
  bootstrapApplication,
} from "@angular/platform-browser";
import { App } from "./app/app";
import { config } from "./app/app.config.server";

/**
 * Server bootstrap used by Angular SSR and prerendering: the browser app
 * plus server rendering providers.
 */
const bootstrap = (
  context: BootstrapContext,
): ReturnType<typeof bootstrapApplication> =>
  bootstrapApplication(App, config, context);

export default bootstrap;
