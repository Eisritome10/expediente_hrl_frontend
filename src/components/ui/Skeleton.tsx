import { Skeleton as SkeletonPrimitive } from '@/components/shadcn/skeleton'

export function Skeleton({ className }: { className?: string }) {
  return <SkeletonPrimitive className={className} />
}
