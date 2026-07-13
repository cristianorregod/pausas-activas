import { toast } from '@/hooks/use-toast'

export function showSuccessToast(message: string) {
  toast({ description: message, duration: 3000 })
}

export function showErrorToast(message: string) {
  toast({ description: message, variant: 'destructive', duration: Infinity })
}
