import { motion } from 'framer-motion';

export default function EarthFallback() {
  return (
    <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
      {/* Star field */}
      <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at center, #0d0d1a 0%, #09090b 100%)' }}>
        {Array.from({ length: 80 }).map((_, i) => (
          <motion.div
            key={i}
            className="absolute rounded-full bg-white"
            style={{
              width: Math.random() * 2 + 0.5,
              height: Math.random() * 2 + 0.5,
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              opacity: Math.random() * 0.6 + 0.1,
            }}
            animate={{ opacity: [null, Math.random() * 0.3 + 0.1, null] }}
            transition={{ repeat: Infinity, duration: Math.random() * 4 + 2, delay: Math.random() * 3 }}
          />
        ))}
      </div>

      {/* Earth sphere */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 60, ease: 'linear' }}
        className="relative"
        style={{ width: 500, height: 500 }}
      >
        {/* Main sphere */}
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background: 'radial-gradient(circle at 35% 35%, #1e4480 0%, #0f2744 45%, #060f1e 100%)',
            boxShadow: `
              inset -40px -20px 60px rgba(0,0,0,0.8),
              inset 20px 10px 40px rgba(30,80,160,0.3),
              0 0 80px rgba(139,92,246,0.15),
              0 0 160px rgba(139,92,246,0.08)
            `,
          }}
        />

        {/* Cloud streaks */}
        {[
          { top: '22%', left: '20%', width: '35%', opacity: 0.25, rotation: -15 },
          { top: '38%', left: '40%', width: '45%', opacity: 0.2, rotation: -8 },
          { top: '55%', left: '15%', width: '40%', opacity: 0.22, rotation: -12 },
          { top: '70%', left: '30%', width: '30%', opacity: 0.18, rotation: -5 },
        ].map((c, i) => (
          <div
            key={i}
            className="absolute rounded-full"
            style={{
              top: c.top,
              left: c.left,
              width: c.width,
              height: 12,
              background: 'rgba(255,255,255,0.9)',
              opacity: c.opacity,
              transform: `rotate(${c.rotation}deg)`,
              filter: 'blur(4px)',
            }}
          />
        ))}

        {/* Atmosphere glow rim */}
        <div
          className="absolute rounded-full pointer-events-none"
          style={{
            inset: -8,
            background: 'transparent',
            boxShadow: 'inset 0 0 30px rgba(139,92,246,0.25), 0 0 30px rgba(139,92,246,0.12)',
            borderRadius: '50%',
          }}
        />
      </motion.div>

      {/* Orbiting ring */}
      <motion.div
        animate={{ rotateX: 75, rotateZ: 360 }}
        transition={{ rotateZ: { repeat: Infinity, duration: 20, ease: 'linear' }, rotateX: { duration: 0 } }}
        className="absolute"
        style={{
          width: 560,
          height: 560,
          borderRadius: '50%',
          border: '1px solid rgba(139,92,246,0.15)',
          boxShadow: '0 0 20px rgba(139,92,246,0.08)',
        }}
      />
    </div>
  );
}
