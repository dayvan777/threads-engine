import { Platform } from "react-native";
import { colors, fonts } from "~/theme";

/**
 * A tab's stack on iOS: the native large title in Funnel Display over the warm background, a transparent bar
 * (system scroll edge effect on iOS 26). On the web the screen draws its own header (ui/TabHeader.web.tsx).
 */
export const tabStackOptions =
  Platform.OS === "web"
    ? ({ headerShown: false, contentStyle: { backgroundColor: colors.bg } } as const)
    : ({
        headerLargeTitle: true,
        headerTransparent: true,
        headerShadowVisible: false,
        headerLargeTitleShadowVisible: false,
        headerLargeTitleStyle: { fontFamily: fonts.display700, fontSize: 34, color: colors.ink },
        headerTitleStyle: { fontFamily: fonts.sans600, fontSize: 17, color: colors.ink },
        headerTintColor: colors.ink,
        contentStyle: { backgroundColor: colors.bg },
      } as const);
