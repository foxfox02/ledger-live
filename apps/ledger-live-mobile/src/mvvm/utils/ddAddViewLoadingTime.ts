import { DdRum } from "~/datadogShim";
import { logStartupEvent } from "./logStartupTime";

export function ddAddViewLoadingTime() {
  logStartupEvent("DD view loaded");
  DdRum.addViewLoadingTime(true);
}
