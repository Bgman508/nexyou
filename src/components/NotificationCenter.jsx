import React, { useState, useEffect, useCallback } from 'react';
import { Notification } from '@/entities/Notification';
import { User } from '@/entities/User';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Bell, Zap, DollarSign, UserPlus, MessageSquare } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import LoadingSpinner from './LoadingSpinner';
import { formatDistanceToNow } from 'date-fns';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';

const notificationIcons = {
  connection_request: <UserPlus className="w-4 h-4 text-blue-400" />,
  new_message: <MessageSquare className="w-4 h-4 text-purple-400" />,
  payment_received: <DollarSign className="w-4 h-4 text-green-400" />,
  ai_insight: <Zap className="w-4 h-4 text-yellow-400" />,
  safety_alert: <UserPlus className="w-4 h-4 text-red-400" />,
  default: <Bell className="w-4 h-4 text-gray-400" />,
};

const NotificationItem = ({ notification, onMarkAsRead }) => {
  const Icon = notificationIcons[notification.type] || notificationIcons.default;
  const content = (
    <div className="flex items-start gap-3">
      <div className="mt-1">{Icon}</div>
      <div className="flex-1">
        <p className="text-sm font-medium text-white">{notification.title}</p>
        <p className="text-xs text-gray-400">{notification.message}</p>
        <p className="text-xs text-gray-500 mt-1">
          {formatDistanceToNow(new Date(notification.created_date), { addSuffix: true })}
        </p>
      </div>
      {!notification.is_read && <div className="w-2 h-2 rounded-full bg-blue-500 mt-1" />}
    </div>
  );

  const handleClick = () => {
    if (!notification.is_read) {
      onMarkAsRead(notification.id);
    }
  };

  if (notification.data?.action_url) {
    return (
      <Link to={notification.data.action_url} onClick={handleClick} className="block p-3 hover:bg-white/10 rounded-lg">
        {content}
      </Link>
    );
  }

  return (
    <div onClick={handleClick} className="p-3 hover:bg-white/10 rounded-lg cursor-pointer">
      {content}
    </div>
  );
};

export default function NotificationCenter() {
  const [notifications, setNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [user, setUser] = useState(null);

  const unreadCount = notifications.filter(n => !n.is_read).length;

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      const userNotifications = await Notification.filter(
        { user_email: { '$eq': user.email } },
        '-created_date',
        20
      );
      setNotifications(userNotifications);
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    const getUser = async () => {
      try {
        const currentUser = await User.me();
        setUser(currentUser);
      } catch (e) { /* Not logged in */ }
    };
    getUser();
  }, []);

  useEffect(() => {
    if (isOpen && user) {
      fetchNotifications();
    }
  }, [isOpen, user, fetchNotifications]);

  const markAsRead = async (notificationId) => {
    try {
      await Notification.update(notificationId, { is_read: true });
      setNotifications(prev => 
        prev.map(n => n.id === notificationId ? { ...n, is_read: true } : n)
      );
    } catch (err) {
      toast.error('Failed to mark notification as read.');
    }
  };

  const markAllAsRead = async () => {
    const unreadIds = notifications.filter(n => !n.is_read).map(n => n.id);
    if(unreadIds.length === 0) return;

    try {
        await Promise.all(unreadIds.map(id => Notification.update(id, {is_read: true})));
        fetchNotifications();
        toast.success("All notifications marked as read.");
    } catch(err) {
        toast.error("Could not mark all notifications as read.");
    }
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative text-white hover:bg-white/10">
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <Badge className="absolute -top-1 -right-1 h-4 w-4 justify-center p-0 text-xs bg-red-500 text-white">
              {unreadCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 bg-[#1A1A1A] border-white/20 text-white p-0">
        <div className="p-3 flex justify-between items-center border-b border-white/10">
          <h4 className="font-semibold">Notifications</h4>
          {unreadCount > 0 && 
            <Button variant="link" size="sm" onClick={markAllAsRead} className="text-[#00FF9C] h-auto p-0">Mark all as read</Button>
          }
        </div>
        {isLoading ? (
          <div className="p-4">
            <LoadingSpinner centered />
          </div>
        ) : notifications.length === 0 ? (
          <p className="text-center text-gray-400 py-8 text-sm">No new notifications.</p>
        ) : (
          <div className="max-h-96 overflow-y-auto">
            {notifications.map(n => (
              <NotificationItem key={n.id} notification={n} onMarkAsRead={markAsRead} />
            ))}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}