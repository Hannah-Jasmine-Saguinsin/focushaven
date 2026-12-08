export function notificationPermission(): NotificationPermission | "unsupported" {
  return window.isSecureContext && typeof Notification !== "undefined"
    ? Notification.permission
    : "unsupported";
}

export function notifyCompletion() {
  if (notificationPermission() !== "granted") return;
  try {
    new Notification("FocusHaven", { body: "Your session is complete." });
  } catch {
    // Some platforms expose permission but don't support page notifications.
  }
}
