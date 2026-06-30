import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "om.diwan.stays",
  appName: "Diwan Stays",
  webDir: "dist",
  server: {
    androidScheme: "https",
    cleartext: true,
  },
  android: {
    allowMixedContent: true,
  },
};

export default config;
