import { motion } from 'framer-motion';

export function LoadingScreen() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center perspective-[1000px]" role="status" aria-label="Loading">
      <motion.div
        initial={{ opacity: 0, z: -100 }}
        animate={{ opacity: 1, z: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="flex flex-col items-center gap-10"
        style={{ transformStyle: 'preserve-3d' }}
      >
        <div className="relative w-24 h-24" style={{ transformStyle: 'preserve-3d' }}>
          {/* 3D Orbiting Rings */}
          <motion.div
            animate={{ rotateX: [60, 60], rotateY: [0, 360], rotateZ: [0, 360] }}
            transition={{ repeat: Infinity, duration: 2, ease: 'linear' }}
            className="absolute inset-0 rounded-full border border-primary/40"
            style={{ 
              boxShadow: '0 0 20px hsl(var(--primary) / 0.3), inset 0 0 20px hsl(var(--primary) / 0.3)' 
            }}
          />
          <motion.div
            animate={{ rotateX: [60, 60], rotateY: [360, 0], rotateZ: [0, -360] }}
            transition={{ repeat: Infinity, duration: 2.5, ease: 'linear' }}
            className="absolute inset-2 rounded-full border border-primary/60"
            style={{ 
              boxShadow: '0 0 15px hsl(var(--primary) / 0.4), inset 0 0 15px hsl(var(--primary) / 0.4)' 
            }}
          />
          <motion.div
            animate={{ rotateX: [0, 360], rotateY: [60, 60], rotateZ: [0, 360] }}
            transition={{ repeat: Infinity, duration: 3, ease: 'linear' }}
            className="absolute inset-4 rounded-full border-2 border-primary"
            style={{ 
              boxShadow: '0 0 10px hsl(var(--primary) / 0.6), inset 0 0 10px hsl(var(--primary) / 0.6)' 
            }}
          />
          {/* Core Energy Sphere */}
          <div className="absolute inset-0 flex items-center justify-center">
            <motion.div
              animate={{ scale: [1, 1.3, 1], opacity: [0.7, 1, 0.7] }}
              transition={{ repeat: Infinity, duration: 1.5, ease: 'easeInOut' }}
              className="w-6 h-6 rounded-full bg-primary"
              style={{ filter: 'blur(3px) drop-shadow(0 0 12px hsl(var(--primary) / 1))' }}
            />
          </div>
        </div>

        <div className="text-center space-y-3" style={{ transform: 'translateZ(20px)' }}>
          <motion.h1
            animate={{ opacity: [0.7, 1, 0.7] }}
            transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
            className="text-2xl font-black tracking-[0.4em] text-foreground uppercase"
          >
            Weather<span className="text-primary">-Cast</span>
          </motion.h1>
          <div className="flex justify-center gap-1">
            {[0, 1, 2].map(i => (
              <motion.div
                key={i}
                animate={{ opacity: [0.2, 1, 0.2], scale: [0.8, 1.2, 0.8] }}
                transition={{ repeat: Infinity, duration: 1, delay: i * 0.2, ease: 'easeInOut' }}
                className="w-1.5 h-1.5 rounded-full bg-primary"
              />
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
