import type { Config } from "@react-router/dev/config";

export default {
  appDirectory: "app",
  // This deployment is a static UI preview. Backend/auth integration will be
  // added separately, so Cloudflare should serve the client bundle only.
  ssr: false,
  splitRouteModules: false,
  routeDiscovery: { mode: "initial" },
} satisfies Config;
