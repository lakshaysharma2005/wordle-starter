import { motion } from 'motion/react'
import { EASE_OUT } from '../easing.js'

const MotionSpan = motion.span

/** Slides a line of text up from behind its own bottom edge. */
function MaskedLine({ animated, delay, children }) {
  return (
    <span className="masked-line">
      <MotionSpan
        initial={animated ? { y: '100%' } : false}
        animate={{ y: 0 }}
        transition={{ duration: 0.65, delay, ease: EASE_OUT }}
      >
        {children}
      </MotionSpan>
    </span>
  )
}

export default MaskedLine
