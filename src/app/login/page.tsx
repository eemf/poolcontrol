
'use client'

import { PantallaCarga } from '@/components/movil/esqueleto';
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { signInWithEmailAndPassword, setPersistence, browserSessionPersistence, browserLocalPersistence } from 'firebase/auth'
import { useFirebase, useUser } from '@/firebase'
import { SESION_ACTIVA_KEY, RECORDAR_SESION_KEY } from '@/firebase/provider'
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Dices, Loader2, Eye, EyeOff } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { useIsMobile } from '@/hooks/use-mobile'
import { cn } from '@/lib/utils'
import { LoginMovil } from './_components/login-movil'

const loginSchema = z.object({
  email: z.string().trim().email({ message: "Introduce un correo electrónico válido." }),
  // Sin espacios sobrantes: los teclados del teléfono a veces añaden uno al inicio o al final.
  password: z.string().trim().min(1, { message: "La contraseña es obligatoria." }),
  recordar: z.boolean(),
})

type LoginFormValues = z.infer<typeof loginSchema>

export default function LoginPage() {
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [loginInitiated, setLoginInitiated] = useState(false);
  const router = useRouter()
  const { auth } = useFirebase()
  const { user, isUserLoading, isAdmin } = useUser();
  const { toast } = useToast()
  const movil = useIsMobile()

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
      recordar: true,
    },
  })

  // Redirect if user is already logged in and their role is determined
  useEffect(() => {
    if (!isUserLoading && user) {
        if (isAdmin) {
            router.replace('/admin-success');
        } else {
            router.replace('/dashboard');
        }
    }
  }, [user, isUserLoading, isAdmin, router]);

  // Handle redirection after a login attempt is successful and user data is available
  useEffect(() => {
    if (loginInitiated && !isUserLoading && user) {
        toast({
            title: "Autenticación exitosa",
            description: `Rol detectado: ${isAdmin ? 'Superadministrador' : 'Usuario de sucursal'}. Redirigiendo...`,
            duration: 3000
        });

        setTimeout(() => {
            if (isAdmin) {
                router.push('/admin-success');
            } else {
                router.push('/dashboard');
            }
        }, 1000);
    }
  }, [loginInitiated, user, isUserLoading, isAdmin, router, toast]);

  const onSubmit = async (values: LoginFormValues) => {
    setLoading(true)
    setLoginInitiated(true);
    
    try {
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(SESION_ACTIVA_KEY, 'true');
        if (values.recordar) localStorage.setItem(RECORDAR_SESION_KEY, 'true');
        else localStorage.removeItem(RECORDAR_SESION_KEY);
      }
      await setPersistence(auth, values.recordar ? browserLocalPersistence : browserSessionPersistence);
      await signInWithEmailAndPassword(auth, values.email, values.password);
    } catch (error: any) {
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem(SESION_ACTIVA_KEY);
        localStorage.removeItem(RECORDAR_SESION_KEY);
      }
      setLoading(false);
      setLoginInitiated(false);
      
      let errorMessage = "Las credenciales son incorrectas. Por favor, inténtalo de nuevo.";
      
      // Cada causa con su mensaje; las demás muestran el código para poder diagnosticarlas.
      const mensajes: Record<string, string> = {
        'auth/user-disabled': "Esta cuenta ha sido deshabilitada.",
        'auth/too-many-requests': "Demasiados intentos fallidos. Espera unos minutos o restablece la contraseña.",
        'auth/network-request-failed': "Sin conexión con el servidor. Revisa el internet e inténtalo de nuevo.",
        'auth/invalid-email': "El correo no tiene un formato válido.",
      };
      if (mensajes[error.code]) errorMessage = mensajes[error.code];
      else if (error.code && error.code !== 'auth/invalid-credential' && error.code !== 'auth/wrong-password' && error.code !== 'auth/user-not-found') {
        errorMessage = `No se pudo iniciar sesión (${error.code}).`;
      }

      toast({
        variant: "destructive",
        title: "Error al iniciar sesión",
        description: errorMessage,
      })
    } 
  }
  
  if (isUserLoading || (loginInitiated && !user)) {
      return (
        <PantallaCarga />
      );
  }

  if (user) return null;
  if (movil) return <LoginMovil form={form} cargando={loading} onSubmit={onSubmit} />

  return (
    <div className="flex items-center justify-center min-h-screen bg-background p-4">
      <Card className="w-full max-w-sm shadow-xl rounded-2xl border-muted/60">
        <CardHeader className="text-center pb-2">
          <Dices className="mx-auto h-12 w-12 text-primary" />
          <CardTitle className="mt-4 text-2xl font-headline font-bold">Pool Control</CardTitle>
          <CardDescription className="font-body">Inicia sesión para administrar tu sucursal</CardDescription>
        </CardHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} noValidate autoComplete="off">
            <CardContent className="space-y-4 pt-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem className="space-y-1">
                    <FormLabel className="text-xs font-semibold ml-1">Correo electrónico</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="usuario@sucursal.com"
                        className="rounded-full h-11"
                        disabled={loading}
                        autoComplete="off"
                        data-lpignore="true"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-[0.625rem] ml-1" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem className="space-y-1">
                    <FormLabel className="text-xs font-semibold ml-1">Contraseña</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input
                          type={showPassword ? "text" : "password"}
                          placeholder="••••••"
                          className="rounded-full h-11 pr-10"
                          disabled={loading}
                          autoComplete="new-password"
                          data-lpignore="true"
                          {...field}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="absolute right-1 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full text-muted-foreground hover:bg-transparent"
                          onClick={() => setShowPassword(!showPassword)}
                          tabIndex={-1}
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                      </div>
                    </FormControl>
                    <FormMessage className="text-[0.625rem] ml-1" />
                  </FormItem>
                )}
              />
              <label className="flex items-center gap-2 ml-1 text-xs font-semibold cursor-pointer select-none">
                <input type="checkbox" disabled={loading} {...form.register('recordar')} className="h-4 w-4 accent-sky-600" />
                Mantener sesión abierta
              </label>
            </CardContent>
            <CardFooter className="pt-2 pb-8">
              <Button type="submit" className="w-full rounded-full h-11 font-bold shadow-lg shadow-primary/20" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Verificando...
                  </>
                ) : 'Ingresar al sistema'}
              </Button>
            </CardFooter>
          </form>
        </Form>
      </Card>
    </div>
  )
}
