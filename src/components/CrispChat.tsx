import { useEffect } from 'react';

const CRISP_WEBSITE_ID = 'e09f12f6-bcab-4f2c-a9eb-879ebbc9b795';

declare global {
  interface Window {
    $crisp: unknown[];
    CRISP_WEBSITE_ID: string;
  }
}

interface CrispChatProps {
  enabled?: boolean;
}

const CrispChat = ({ enabled = true }: CrispChatProps) => {
  useEffect(() => {
    // Only load Crisp when enabled
    if (!enabled) {
      // Hide Crisp if it was already loaded
      if (window.$crisp) {
        window.$crisp.push(['do', 'chat:hide']);
      }
      return;
    }

    // Initialize Crisp
    window.$crisp = [];
    window.CRISP_WEBSITE_ID = CRISP_WEBSITE_ID;

    // Customize Crisp theme to match app (sky-500 / blue theme)
    window.$crisp.push(['config', 'color:theme', 'blue']);
    
    // Set position to bottom right
    window.$crisp.push(['config', 'position:reverse', false]);

    // Send automatic welcome message when chat is opened
    window.$crisp.push(['on', 'chat:opened', () => {
      // Check if we already sent the welcome message this session
      const welcomeSent = sessionStorage.getItem('crisp_welcome_sent');
      if (!welcomeSent) {
        window.$crisp.push(['do', 'message:show', ['text', '👋 Bonjour ! Comment puis-je vous aider avec JAROD ?']]);
        sessionStorage.setItem('crisp_welcome_sent', 'true');
      }
    }]);

    // Check if script already exists
    const existingScript = document.querySelector('script[src="https://client.crisp.chat/l.js"]');
    
    if (!existingScript) {
      // Load Crisp script
      const script = document.createElement('script');
      script.src = 'https://client.crisp.chat/l.js';
      script.async = true;
      document.head.appendChild(script);
    } else {
      // Show Crisp if it was hidden
      window.$crisp.push(['do', 'chat:show']);
    }

    return () => {
      // Hide on unmount/disable
      if (window.$crisp) {
        window.$crisp.push(['do', 'chat:hide']);
      }
    };
  }, [enabled]);

  return null;
};

export default CrispChat;
