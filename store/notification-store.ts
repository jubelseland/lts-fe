import { create } from "zustand";

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
}

interface NotificationState {
  notifications: NotificationItem[];
  unreadCount: number;
  markAllAsRead: () => void;
  addNotification: (item: NotificationItem) => void;
}

export const useNotificationStore = create<NotificationState>()((set) => ({
  notifications: [
    {
      id: "1",
      title: "Jadwal Turnamen!",
      body: "Pertandingan Soccer Tournament U-12 besok jam 08.00 WIB di Lapangan A.",
      time: "2 jam lalu",
      read: false,
    },
    {
      id: "2",
      title: "Pengingat SPP",
      body: "Ada tunggakan SPP yang harus segera dikonfirmasi.",
      time: "1 hari lalu",
      read: false,
    },
  ],
  unreadCount: 2,
  markAllAsRead: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
      unreadCount: 0,
    })),
  addNotification: (item) =>
    set((state) => ({
      notifications: [item, ...state.notifications],
      unreadCount: state.unreadCount + 1,
    })),
}));
