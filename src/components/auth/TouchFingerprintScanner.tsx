import { useRef, useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Fingerprint, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { TouchData } from '@/hooks/useTouchFingerprint';

interface TouchFingerprintScannerProps {
  onCapture: (touchData: TouchData[]) => void;
  isScanning: boolean;
  status: 'idle' | 'scanning' | 'success' | 'error';
  statusMessage?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const TouchFingerprintScanner = ({
  onCapture,
  isScanning,
  status,
  statusMessage,
  size = 'md',
}: TouchFingerprintScannerProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [touchData, setTouchData] = useState<TouchData[]>([]);
  const [isPressed, setIsPressed] = useState(false);
  const [progress, setProgress] = useState(0);
  const [scanLines, setScanLines] = useState<number[]>([]);

  const sizeConfig = {
    sm: { container: 'w-36 h-36', icon: 'h-16 w-16', ring: 'w-40 h-40' },
    md: { container: 'w-48 h-48', icon: 'h-20 w-20', ring: 'w-52 h-52' },
    lg: { container: 'w-56 h-56', icon: 'h-24 w-24', ring: 'w-60 h-60' },
  };

  const config = sizeConfig[size];

  // Animated scan lines
  useEffect(() => {
    if (status === 'scanning' && isPressed) {
      const interval = setInterval(() => {
        setScanLines(prev => {
          const newLines = [...prev, Math.random() * 100];
          return newLines.slice(-5);
        });
      }, 150);
      return () => clearInterval(interval);
    }
    setScanLines([]);
  }, [status, isPressed]);

  // Handle touch/mouse events
  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    if (!isScanning || status !== 'scanning') return;
    
    e.preventDefault();
    setIsPressed(true);
    
    const point = getPointerPosition(e);
    setTouchData([point]);
    setProgress(0);
  }, [isScanning, status]);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!isPressed || !isScanning || status !== 'scanning') return;
    
    e.preventDefault();
    const point = getPointerPosition(e);
    
    setTouchData(prev => {
      const newData = [...prev, point];
      const newProgress = Math.min((newData.length / 32) * 100, 100);
      setProgress(newProgress);
      return newData;
    });
  }, [isPressed, isScanning, status]);

  const handlePointerUp = useCallback(() => {
    if (!isPressed) return;
    
    setIsPressed(false);
    
    if (touchData.length >= 20 && progress >= 60) {
      onCapture(touchData);
    } else if (touchData.length > 0) {
      // Reset for another attempt
      setTouchData([]);
      setProgress(0);
    }
  }, [isPressed, touchData, progress, onCapture]);

  const getPointerPosition = (e: React.PointerEvent): TouchData => {
    const container = containerRef.current;
    if (!container) return { x: 0, y: 0, pressure: 0.5, timestamp: Date.now() };

    const rect = container.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const pressure = e.pressure || 0.5;

    return { x, y, pressure, timestamp: Date.now() };
  };

  // Reset when status changes
  useEffect(() => {
    if (status === 'scanning') {
      setTouchData([]);
      setProgress(0);
    }
  }, [status]);

  const getStatusText = () => {
    if (statusMessage) return statusMessage;
    switch (status) {
      case 'success':
        return 'Authentication successful!';
      case 'error':
        return 'Not recognized. Try again.';
      case 'scanning':
        return isPressed ? 'Keep holding...' : 'Touch & hold the fingerprint';
      default:
        return 'Ready to scan';
    }
  };

  return (
    <div className="flex flex-col items-center gap-6">
      {/* Main Scanner Container */}
      <div className="relative flex items-center justify-center">
        {/* Outer Glow Ring */}
        <motion.div
          className={cn(
            "absolute rounded-full",
            config.ring,
            status === 'scanning' && isPressed ? 'bg-primary/20' : 'bg-transparent'
          )}
          animate={status === 'scanning' ? {
            scale: [1, 1.05, 1],
            opacity: [0.5, 0.8, 0.5],
          } : {}}
          transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
        />

        {/* Rotating Border Ring */}
        <motion.div
          className={cn(
            "absolute rounded-full border-2 border-dashed",
            config.ring,
            status === 'success' ? 'border-emerald-500' :
            status === 'error' ? 'border-destructive' :
            'border-primary/40'
          )}
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 8, ease: 'linear' }}
        />

        {/* Scanner Circle with Fingerprint */}
        <motion.div
          ref={containerRef}
          className={cn(
            "relative rounded-full cursor-pointer overflow-hidden touch-none",
            "flex items-center justify-center",
            config.container,
            status === 'success' ? 'bg-gradient-to-br from-emerald-500/20 to-emerald-600/30' :
            status === 'error' ? 'bg-gradient-to-br from-destructive/20 to-destructive/30' :
            isPressed ? 'bg-gradient-to-br from-primary/30 to-accent/40' :
            'bg-gradient-to-br from-primary/10 via-accent/5 to-primary/15'
          )}
          whileHover={status === 'scanning' ? { scale: 1.02 } : {}}
          whileTap={status === 'scanning' ? { scale: 0.98 } : {}}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        >
          {/* Fingerprint Pattern Lines Background */}
          <div className="absolute inset-0 overflow-hidden opacity-30">
            <svg viewBox="0 0 100 100" className="w-full h-full">
              {/* Fingerprint-like curved lines */}
              {[...Array(8)].map((_, i) => (
                <motion.ellipse
                  key={i}
                  cx="50"
                  cy={55 + i * 2}
                  rx={35 - i * 3}
                  ry={25 - i * 2.5}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  className="text-primary"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ delay: i * 0.1, duration: 0.5 }}
                />
              ))}
              {/* Top curves */}
              {[...Array(6)].map((_, i) => (
                <motion.path
                  key={`top-${i}`}
                  d={`M ${25 + i * 2} ${40 - i * 3} Q 50 ${20 - i * 2} ${75 - i * 2} ${40 - i * 3}`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  className="text-primary"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ delay: 0.5 + i * 0.1, duration: 0.5 }}
                />
              ))}
            </svg>
          </div>

          {/* Scan Line Effect */}
          <AnimatePresence>
            {status === 'scanning' && isPressed && (
              <>
                {scanLines.map((pos, i) => (
                  <motion.div
                    key={i}
                    className="absolute left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-primary to-transparent"
                    initial={{ top: '0%', opacity: 0 }}
                    animate={{ top: `${pos}%`, opacity: [0, 1, 0] }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.8 }}
                  />
                ))}
              </>
            )}
          </AnimatePresence>

          {/* Progress Ring */}
          {status === 'scanning' && (
            <svg className="absolute inset-0 w-full h-full -rotate-90">
              <circle
                cx="50%"
                cy="50%"
                r="48%"
                fill="none"
                stroke="hsl(var(--primary) / 0.2)"
                strokeWidth="3"
              />
              <motion.circle
                cx="50%"
                cy="50%"
                r="48%"
                fill="none"
                stroke="hsl(var(--primary))"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={`${progress * 3.01} 301`}
                initial={{ strokeDasharray: '0 301' }}
                animate={{ strokeDasharray: `${progress * 3.01} 301` }}
                transition={{ duration: 0.1 }}
              />
            </svg>
          )}

          {/* Center Icon */}
          <motion.div
            className="relative z-10"
            animate={
              status === 'scanning' && !isPressed ? {
                scale: [1, 1.1, 1],
              } : {}
            }
            transition={{ repeat: Infinity, duration: 2 }}
          >
            {status === 'success' ? (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 400 }}
              >
                <CheckCircle2 className={cn(config.icon, 'text-emerald-500')} />
              </motion.div>
            ) : status === 'error' ? (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 400 }}
              >
                <AlertCircle className={cn(config.icon, 'text-destructive')} />
              </motion.div>
            ) : status === 'scanning' && isPressed ? (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 2, ease: 'linear' }}
              >
                <Loader2 className={cn(config.icon, 'text-primary')} />
              </motion.div>
            ) : (
              <Fingerprint 
                className={cn(
                  config.icon, 
                  'text-primary transition-all duration-300',
                  status === 'scanning' && 'drop-shadow-[0_0_15px_hsl(var(--primary))]'
                )} 
              />
            )}
          </motion.div>

          {/* Pulse Ripples on Press */}
          <AnimatePresence>
            {isPressed && status === 'scanning' && (
              <>
                {[...Array(3)].map((_, i) => (
                  <motion.div
                    key={i}
                    className="absolute inset-0 rounded-full border-2 border-primary/40"
                    initial={{ scale: 0.5, opacity: 0.8 }}
                    animate={{ scale: 1.3, opacity: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{
                      repeat: Infinity,
                      duration: 1.5,
                      delay: i * 0.4,
                    }}
                  />
                ))}
              </>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Corner Decorations */}
        <div className="absolute -top-1 -left-1 w-4 h-4 border-l-2 border-t-2 border-primary/60 rounded-tl-lg" />
        <div className="absolute -top-1 -right-1 w-4 h-4 border-r-2 border-t-2 border-primary/60 rounded-tr-lg" />
        <div className="absolute -bottom-1 -left-1 w-4 h-4 border-l-2 border-b-2 border-primary/60 rounded-bl-lg" />
        <div className="absolute -bottom-1 -right-1 w-4 h-4 border-r-2 border-b-2 border-primary/60 rounded-br-lg" />
      </div>

      {/* Status Text */}
      <motion.div
        key={status + (isPressed ? '-pressed' : '')}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center space-y-1"
      >
        <p className={cn(
          'font-semibold text-lg',
          status === 'success' && 'text-emerald-500',
          status === 'error' && 'text-destructive',
          (status === 'idle' || status === 'scanning') && 'text-foreground'
        )}>
          {getStatusText()}
        </p>
        {status === 'scanning' && (
          <motion.p 
            className="text-xs text-muted-foreground"
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ repeat: Infinity, duration: 2 }}
          >
            {isPressed ? `${Math.round(progress)}% captured` : 'Move finger slowly when pressed'}
          </motion.p>
        )}
      </motion.div>
    </div>
  );
};
