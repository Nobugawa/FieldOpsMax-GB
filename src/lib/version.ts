import packageJson from "../../package.json";

/** Single source of truth: package.json "version". Footer renders this on every screen. */
export const APP_VERSION = `v${packageJson.version}`;
