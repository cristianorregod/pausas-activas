import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Navigate, useSearchParams } from 'react-router-dom'
import { useAuth, useLogin } from '@/hooks/useAuth'
import { getApiErrorMessage } from '@/lib/api-error'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const loginSchema = z.object({
  email: z.string().min(1, 'Requerido').email('Ingresa un email válido'),
  password: z.string().min(1, 'Requerido'),
})

type LoginFormValues = z.infer<typeof loginSchema>

export default function Login() {
  const { isAuthenticated } = useAuth()
  const [searchParams] = useSearchParams()
  const login = useLogin()

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  })

  useEffect(() => {
    if (searchParams.get('reason') === 'expired') {
      setError('root', { message: 'Sesión expirada. Vuelve a ingresar.' })
    }
  }, [searchParams, setError])

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  const onSubmit = (values: LoginFormValues) => {
    clearErrors('root')
    login.mutate(values, {
      onError: (error) => {
        setError('root', { message: getApiErrorMessage(error) })
      },
    })
  }

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#EAF1F6]">
      <div className="absolute -left-40 -top-40 h-[640px] w-[640px] rounded-full bg-[radial-gradient(circle_at_30%_30%,rgba(234,75,30,0.10),rgba(234,75,30,0)_70%)]" />

      <div className="relative z-10 w-[400px] rounded-2xl bg-card p-10 shadow-[0_20px_50px_rgba(13,43,62,0.10)]">
        <div className="mb-0.5 flex items-baseline gap-2">
          <span className="font-heading text-[26px] font-bold tracking-wide text-primary">
            IDICO
          </span>
          <span className="text-[10px] font-semibold tracking-wide text-primary">TM SM</span>
        </div>
        <div className="mb-7 text-[10px] font-semibold tracking-[1.5px] text-primary">
          // PROCUREMENT TRANSFORMATION
        </div>

        <h1 className="mb-1 font-heading text-xl font-semibold text-foreground">
          Panel de administración
        </h1>
        <p className="mb-7 text-[13px] text-muted-foreground">
          Ingresa con tu email para continuar
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="username"
              aria-describedby={errors.email ? 'email-error' : undefined}
              {...register('email')}
              className="mt-1.5"
            />
            {errors.email && (
              <p id="email-error" className="mt-1.5 text-xs text-destructive">
                {errors.email.message}
              </p>
            )}
          </div>

          <div>
            <Label htmlFor="password">Contraseña</Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              aria-describedby={errors.password ? 'password-error' : undefined}
              {...register('password')}
              className="mt-1.5"
            />
            {errors.password && (
              <p id="password-error" className="mt-1.5 text-xs text-destructive">
                {errors.password.message}
              </p>
            )}
          </div>

          {errors.root && (
            <p className="text-sm text-destructive" role="alert">
              {errors.root.message}
            </p>
          )}

          <Button
            type="submit"
            className="mt-1.5 font-heading"
            disabled={login.isPending}
          >
            {login.isPending ? 'Ingresando…' : 'Iniciar sesión'}
          </Button>
        </form>

        <div className="mt-6 text-center text-[11px] tracking-wide text-muted-foreground/70">
          Powered by CED
        </div>
      </div>
    </div>
  )
}
