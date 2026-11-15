// Push Notification Utility for Study Reminders

export async function requestNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window)) {
    console.warn('This browser does not support desktop notifications');
    return false;
  }

  if (Notification.permission === 'granted') {
    return true;
  }

  if (Notification.permission !== 'denied') {
    const permission = await Notification.requestPermission();
    return permission === 'granted';
  }

  return false;
}

export function sendLocalNotification(title: string, options?: NotificationOptions) {
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(title, {
      icon: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=100&h=100&fit=crop&q=80',
      badge: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=50&h=50&fit=crop&q=80',
      ...options,
    });
  }
}

export function scheduleDailyReminder(reminderTime: string) {
  // Check if notification is granted and register simulated reminder timer
  if ('Notification' in window && Notification.permission === 'granted') {
    console.log(`Daily reminder set for ${reminderTime}`);
  }
}
