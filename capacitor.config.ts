import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.armaos.workspacear",
  appName: "Workspace AR",
  webDir: "dist",
  server: { androidScheme: "https" },
};

export default config;
