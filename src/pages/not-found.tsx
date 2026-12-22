import { Link } from "wouter";
import { motion } from "framer-motion";
import { CloudOff, Home } from "lucide-react";
import { GlassCard } from "@/components/GlassCard";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <GlassCard className="w-full max-w-md p-10 flex flex-col items-center gap-6 text-center">
          <div className="w-20 h-20 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center">
            <CloudOff size={36} className="text-primary" strokeWidth={1.5} />
          </div>

          <div className="space-y-2">
            <h1 className="text-5xl font-black text-foreground tracking-tight">404</h1>
            <p className="text-lg font-semibold text-foreground">Page Not Found</p>
            <p className="text-sm text-muted-foreground leading-relaxed">
              The page you're looking for doesn't exist or has been moved.
            </p>
          </div>

          <Link href="/">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-bold tracking-wide transition-all shadow-[0_0_20px_hsl(var(--primary) / 0.3)]"
            >
              <Home size={16} />
              Back to Home
            </motion.button>
          </Link>
        </GlassCard>
      </motion.div>
    </div>
  );
}
