import React, { useEffect, useState } from 'react';

/**
 * Simple toast notification.
 * Props: message (string), type ('success'|'error'), onClose (fn)
 */
export default function Toast({ message, type = 'success', onClose }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
      setTimeout(onClose, 300); // allow animation
    }, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  if (!visible) return null;

  const style = type === 'error'
    ? 'bg-red-700 border-red-800 text-white shadow-lg'
    : 'bg-[#1B4332] border-[#14331B] text-white shadow-lg';

  return (
    <div
      className={`fixed top-5 right-5 z-50 px-4 py-3 rounded-2xl text-xs font-semibold backdrop-blur-md border transition-opacity duration-300 ${style}`}
    >
      {message}
    </div>
  );
}
