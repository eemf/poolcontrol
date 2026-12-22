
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
import { useToast } from '@/hooks/use-toast'
import { useIsMobile } from '@/hooks/use-mobile'
import { LoginMovil } from './_components/login-movil'
import { LoginEscritorio } from './_components/login-escritorio'

const loginSchema = z.object({
  email: z.string().trim().email({ message: "Introduce un correo electrónico válido." }),
  // Sin espacios sobrantes: los teclados del teléfono a veces añaden uno al inicio o al final.
  password: z.string().trim().min(1, { message: "La contraseña es obligatoria." }),
  recordar: z.boolean(),
})

type LoginFormValues = z.infer<typeof loginSchema>

export default function LoginPage() {
  const [loading, setLoading] = useState(false)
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
        // Si llegó aquí desde una página del panel con la sesión aún abierta, regresa a esa página.
        const volver = new URLSearchParams(window.location.search).get('volver');
        if (volver && volver.startsWith('/dashboard')) {
            router.replace(volver);
        } else if (isAdmin) {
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

  return <LoginEscritorio form={form} cargando={loading} onSubmit={onSubmit} />
}
