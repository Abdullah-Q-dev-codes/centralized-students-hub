import { useRef, useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Fingerprint, CheckCircle2, AlertCircle, Hand } from 'lucide-react';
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
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [touchData, setTouchData] = useState<TouchData[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [progress, setProgress] = useState(0);
  const animationRef = useRef<number>();

  const sizeConfig = {
    sm: { canvas: 150, icon: 'h-12 w-12', container: 'w-40 h-40' },
    md: { canvas: 200, icon: 'h-16 w-16', container: 'w-52 h-52' },
    lg: { canvas: 250, icon: 'h-20 w-20', container: 'w-64 h-64' },
  };

  const config = sizeConfig[size];

  // Initialize canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size
    canvas.width = config.canvas;
    canvas.height = config.canvas;

    // Draw fingerprint background pattern
    drawFingerprintPattern(ctx, config.canvas);
  }, [config.canvas]);

  // Draw fingerprint-like pattern
  const drawFingerprintPattern = (ctx: CanvasRenderingContext2D, size: number) => {
    ctx.clearRect(0, 0, size, size);
    
    // Background
    ctx.fillStyle = 'hsl(var(--secondary) / 0.3)';
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2 - 2, 0, Math.PI * 2);
    ctx.fill();

    // Fingerprint lines
    ctx.strokeStyle = 'hsl(var(--primary) / 0.15)';
    ctx.lineWidth = 1.5;

    const centerX = size / 2;
    const centerY = size / 2;

    for (let i = 0; i < 12; i++) {
      const radius = 15 + i * 8;
      if (radius > size / 2 - 10) break;

      ctx.beginPath();
      const startAngle = Math.PI * 0.2 + (i % 3) * 0.1;
      const endAngle = Math.PI * 1.8 - (i % 3) * 0.1;
      ctx.arc(centerX, centerY + (i % 2) * 5, radius, startAngle, endAngle);
      ctx.stroke();
    }
  };

  // Handle touch/mouse events
  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    if (!isScanning || status !== 'scanning') return;
    
    e.preventDefault();
    setIsDrawing(true);
    
    const point = getPointerPosition(e);
    setTouchData([point]);
    drawPoint(point);
  }, [isScanning, status]);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!isDrawing || !isScanning || status !== 'scanning') return;
    
    e.preventDefault();
    const point = getPointerPosition(e);
    
    setTouchData(prev => {
      const newData = [...prev, point];
      setProgress(Math.min((newData.length / 50) * 100, 100));
      return newData;
    });
    
    drawPoint(point);
  }, [isDrawing, isScanning, status]);

  const handlePointerUp = useCallback(() => {
    if (!isDrawing) return;
    
    setIsDrawing(false);
    
    if (touchData.length >= 10) {
      onCapture(touchData);
    }
  }, [isDrawing, touchData, onCapture]);

  const getPointerPosition = (e: React.PointerEvent): TouchData => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0, pressure: 0.5, timestamp: Date.now() };

    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const pressure = e.pressure || 0.5;

    return { x, y, pressure, timestamp: Date.now() };
  };

  const drawPoint = (point: TouchData) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const x = point.x * canvas.width;
    const y = point.y * canvas.height;
    const radius = 3 + (point.pressure || 0.5) * 4;

    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = 'hsl(var(--primary) / 0.8)';
    ctx.fill();

    // Glow effect
    ctx.beginPath();
    ctx.arc(x, y, radius + 3, 0, Math.PI * 2);
    ctx.fillStyle = 'hsl(var(--primary) / 0.2)';
    ctx.fill();
  };

  // Reset canvas when status changes
  useEffect(() => {
    if (status === 'scanning') {
      setTouchData([]);
      setProgress(0);
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) drawFingerprintPattern(ctx, config.canvas);
      }
    }
  }, [status, config.canvas]);

  // Pulse animation for idle state
  useEffect(() => {
    if (status === 'idle' || status === 'scanning') {
      const animate = () => {
        animationRef.current = requestAnimationFrame(animate);
      };
      animate();
    }

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [status]);

  const getStatusIcon = () => {
    switch (status) {
      case 'success':
        return <CheckCircle2 className={cn(config.icon, 'text-emerald-500')} />;
      case 'error':
        return <AlertCircle className={cn(config.icon, 'text-destructive')} />;
      case 'scanning':
        return <Hand className={cn(config.icon, 'text-primary animate-pulse')} />;
      default:
        return <Fingerprint className={cn(config.icon, 'text-primary')} />;
    }
  };

  const getStatusText = () => {
    if (statusMessage) return statusMessage;
    switch (status) {
      case 'success':
        return 'Fingerprint captured successfully!';
      case 'error':
        return 'Failed to capture. Try again.';
      case 'scanning':
        return 'Touch and hold to scan...';
      default:
        return 'Ready to scan';
    }
  };

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Scanner Container */}
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className={cn(
          'relative rounded-full flex items-center justify-center overflow-hidden',
          'bg-gradient-to-br from-primary/20 via-accent/10 to-primary/20',
          config.container
        )}
      >
        {/* Ripple Effects */}
        <AnimatePresence>
          {status === 'scanning' && isDrawing && (
            <>
              {[...Array(3)].map((_, i) => (
                <motion.div
                  key={i}
                  className="absolute inset-0 rounded-full border-2 border-primary/40"
                  initial={{ scale: 0.8, opacity: 0.8 }}
                  animate={{ scale: 1.5, opacity: 0 }}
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

        {/* Progress Ring */}
        {status === 'scanning' && (
          <svg
            className="absolute inset-0 w-full h-full -rotate-90"
            viewBox="0 0 100 100"
          >
            <circle
              cx="50"
              cy="50"
              r="46"
              fill="none"
              stroke="hsl(var(--primary) / 0.2)"
              strokeWidth="4"
            />
            <motion.circle
              cx="50"
              cy="50"
              r="46"
              fill="none"
              stroke="hsl(var(--primary))"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={`${progress * 2.89} 289`}
              initial={{ strokeDasharray: '0 289' }}
              animate={{ strokeDasharray: `${progress * 2.89} 289` }}
              transition={{ duration: 0.1 }}
            />
          </svg>
        )}

        {/* Canvas */}
        <canvas
          ref={canvasRef}
          className={cn(
            'absolute rounded-full cursor-pointer touch-none',
            status !== 'scanning' && 'opacity-0'
          )}
          style={{ width: config.canvas, height: config.canvas }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        />

        {/* Status Icon Overlay */}
        {status !== 'scanning' && (
          <motion.div
            key={status}
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.5, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 400 }}
          >
            {getStatusIcon()}
          </motion.div>
        )}

        {/* Touch Area Indicator */}
        {status === 'scanning' && !isDrawing && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 flex items-center justify-center"
          >
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
            >
              {getStatusIcon()}
            </motion.div>
          </motion.div>
        )}
      </motion.div>

      {/* Status Text */}
      <motion.div
        key={status}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center space-y-1"
      >
        <p className={cn(
          'font-medium',
          status === 'success' && 'text-emerald-500',
          status === 'error' && 'text-destructive',
          (status === 'idle' || status === 'scanning') && 'text-muted-foreground'
        )}>
          {getStatusText()}
        </p>
        {status === 'scanning' && (
          <p className="text-xs text-muted-foreground">
            {progress.toFixed(0)}% captured
          </p>
        )}
      </motion.div>
    </div>
  );
};
