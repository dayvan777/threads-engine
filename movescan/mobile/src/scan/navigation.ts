import type { useRouter } from "expo-router";

type Router = ReturnType<typeof useRouter>;

/** Back to the welcome screen after a reset, without leaving old scan screens on the stack. */
export function goHome(router: Router) {
  if (router.canDismiss()) router.dismissAll();
  else router.replace("/");
}
