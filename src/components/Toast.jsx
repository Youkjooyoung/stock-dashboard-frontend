import { createContext, useCallback, useState, useEffect, useRef } from 'react';
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from 'motion/react';
import styles from './Toast.module.css';

// JSDoc 은 .tsx 에서 쓸 때 인자 타입을 알려 주려고 둔다
// eslint-disable-next-line react-refresh/only-export-components
export const ToastContext = createContext({ showToast: /** @type {(message: string, type?: string) => void} */ (() => {}) });

const ICONS = { 
  success: '✓', 
  error: '✕', 
  warning: '⚠', 
  info: 'ℹ' 
};

const DURATIONS = {
  success: 3000,
  error: 5000,
  warning: 4000,
  info: 3000
};

// 아이콘 애니메이션 variants
const iconVariants = {
  success: {
    initial: { scale: 0, rotate: -180 },
    animate: { 
      scale: 1, 
      rotate: 0,
      transition: { 
        type: 'spring',
        stiffness: 260,
        damping: 20
      }
    }
  },
  error: {
    initial: { scale: 0 },
    animate: { 
      scale: 1,
      rotate: [0, -10, 10, -10, 10, 0],
      transition: {
        scale: { type: 'spring', stiffness: 300, damping: 10 },
        rotate: { duration: 0.5, ease: 'easeInOut' }
      }
    }
  },
  warning: {
    initial: { scale: 0, y: -10 },
    animate: { 
      scale: 1,
      y: [0, -5, 0],
      transition: {
        scale: { type: 'spring', stiffness: 300, damping: 15 },
        y: { 
          duration: 1.5,
          ease: 'easeInOut'
        }
      }
    }
  },
  info: {
    initial: { scale: 0, y: 20 },
    animate: { 
      scale: 1,
      y: 0,
      transition: {
        type: 'spring',
        stiffness: 400,
        damping: 10,
        bounce: 0.6
      }
    }
  }
};

// Toast 애니메이션 variants
const toastVariants = {
  initial: { 
    opacity: 0, 
    x: 100,
    scale: 0.8
  },
  animate: { 
    opacity: 1, 
    x: 0,
    scale: 1,
    transition: {
      type: 'spring',
      stiffness: 260,
      damping: 20
    }
  },
  exit: { 
    opacity: 0, 
    x: 100,
    scale: 0.8,
    transition: { duration: 0.2 }
  }
};

function ToastItem({ id, type, message, onRemove }) {
  const [progress, setProgress] = useState(100);
  const [isPaused, setIsPaused] = useState(false);
  const startTimeRef = useRef(0);
  const remainingTimeRef = useRef(DURATIONS[type]);
  const timerRef = useRef(null);
  // 호버로 멈출 때와 언마운트 때 같이 멈춰야 해서 ref 로 둔다.
  const intervalRef = useRef(null);

  const startTimer = useCallback(() => {
    startTimeRef.current = Date.now();
    timerRef.current = setTimeout(() => {
      onRemove(id);
    }, remainingTimeRef.current);

    // Progress 애니메이션
    clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current;
      const remaining = Math.max(0, remainingTimeRef.current - elapsed);
      const newProgress = (remaining / DURATIONS[type]) * 100;
      setProgress(newProgress);

      if (remaining <= 0) {
        clearInterval(intervalRef.current);
      }
    }, 16); // ~60fps
  }, [id, type, onRemove]);

  useEffect(() => {
    startTimer();
    return () => {
      clearInterval(intervalRef.current);
      clearTimeout(timerRef.current);
    };
  }, [startTimer]);

  const handleMouseEnter = () => {
    setIsPaused(true);
    clearInterval(intervalRef.current);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      const elapsed = Date.now() - startTimeRef.current;
      remainingTimeRef.current = Math.max(0, remainingTimeRef.current - elapsed);
    }
  };

  const handleMouseLeave = () => {
    setIsPaused(false);
    startTimer();
  };

  const dismiss = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    onRemove(id);
  };

  return (
    <motion.div 
      className={`${styles.toast} ${styles[type]} ${isPaused ? styles.paused : ''}`}
      variants={toastVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      layout
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      whileHover={{ scale: 1.02 }}>
      
      {/* 아이콘 */}
      <motion.span 
        className={styles.icon}
        variants={iconVariants[type]}
        initial="initial"
        animate="animate">
        {ICONS[type]}
      </motion.span>
      
      {/* 메시지 */}
      <span className={styles.message}>{message}</span>
      
      {/* 닫기 버튼 */}
      <motion.button 
        className={styles.close} 
        type="button" 
        aria-label="알림 닫기"
        onClick={dismiss}
        whileHover={{ scale: 1.2, rotate: 90 }}
        whileTap={{ scale: 0.9 }}
        transition={{ duration: 0.2 }}>
        ✕
      </motion.button>
      
      {/* Progress bar */}
      <motion.div
        className={`${styles.progress} ${isPaused ? styles['progress-paused'] : ''}`}
        initial={{ scaleX: 1 }}
        animate={{
          scaleX: progress / 100,
          transition: { duration: 0.016, ease: 'linear' }
        }}
      />
    </motion.div>
  );
}

let toastSeq = 0;

export function ToastContainer({ children }) {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = 'info') => {
    const id = ++toastSeq; // Date.now() 는 같은 ms 에 두 번 부르면 겹친다
    setToasts(prev => [...prev, { id, type, message }]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className={styles.container} role="status" aria-live="polite">
        <AnimatePresence mode="popLayout">
          {toasts.map((t, index) => (
            <ToastItem 
              key={t.id} 
              {...t} 
              onRemove={removeToast}
              style={{ '--stagger-delay': `${index * 0.1}s` }}
            />
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
