import { useState, useCallback } from 'react';

const colors = { success: '#4CAF50', error: '#f44336', info: '#2196F3' };

export function useNotification() {
  const [notifications, setNotifications] = useState([]);

  const notify = useCallback((message, type = 'info') => {
    const id = Date.now();
    setNotifications(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 3000);
  }, []);

  return { notifications, notify };
}

export default function Notification({ notifications }) {
  return (
    <div style={{ position:'fixed', top:20, right:20, zIndex:9999, display:'flex', flexDirection:'column', gap:8 }}>
      {notifications.map(n => (
        <div key={n.id} style={{
          padding:'12px 24px', borderRadius:8, color:'#fff',
          fontWeight:'bold', boxShadow:'0 4px 12px rgba(0,0,0,0.2)',
          background: colors[n.type] || colors.info,
          animation: 'slideIn 0.3s ease'
        }}>
          {n.message}
        </div>
      ))}
    </div>
  );
}
