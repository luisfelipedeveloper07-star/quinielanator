import { motion } from "framer-motion";

export default function SectionHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="bg-white/10 border-b border-white/10 py-5"
    >
      <div className="mx-auto max-w-7xl px-6 text-center">
        <div className="text-2xl font-semibold">{title}</div>
        {subtitle ? (
          <div className="text-sm text-white/60 mt-1">{subtitle}</div>
        ) : null}
      </div>
    </motion.div>
  );
}
